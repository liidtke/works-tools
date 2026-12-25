#define _GNU_SOURCE
#include <arpa/inet.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <pthread.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <unistd.h>

struct response {
    char *buf;
    size_t len;
};

static struct response resp_hello;
static struct response resp_large;
static struct response resp_login;

static char *make_response(const char *body, size_t body_len, const char *extra_headers, const char *content_type, size_t *out_len) {
    size_t cap = 1024 + body_len + (extra_headers ? strlen(extra_headers) : 0);
    char *buf = malloc(cap);
    int h = snprintf(buf, cap,
        "HTTP/1.1 200 OK\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %zu\r\n"
        "Connection: keep-alive\r\n"
        "%s"
        "\r\n",
        content_type, body_len, extra_headers ? extra_headers : "");
    memcpy(buf + h, body, body_len);
    *out_len = (size_t)h + body_len;
    return buf;
}

static void build_responses(void) {
    const char *hello_body = "{\"message\":\"hello\"}";
    resp_hello.buf = make_response(hello_body, strlen(hello_body), NULL, "application/json", &resp_hello.len);

    const char *login_body = "ok";
    const char *login_headers =
        "X-Works-SignIn: 1\r\n"
        "X-Works-UserId: 1\r\n"
        "X-Works-Email: admin@admin.com\r\n"
        "X-Works-Role: Admin\r\n"
        "X-Works-Name: Admin\r\n"
        "X-Works-OrganizationId: 1\r\n"
        "X-Works-OrganizationName: Acme\r\n";
    resp_login.buf = make_response(login_body, strlen(login_body), login_headers, "text/html; charset=utf-8", &resp_login.len);

    size_t body_len = 65536;
    char *body = malloc(body_len);
    memset(body, 'x', body_len);
    resp_large.buf = make_response(body, body_len, NULL, "application/octet-stream", &resp_large.len);
    free(body);
}

static int send_all(int fd, const char *buf, size_t len) {
    size_t off = 0;
    while (off < len) {
        ssize_t n = send(fd, buf + off, len - off, MSG_NOSIGNAL);
        if (n <= 0) return -1;
        off += (size_t)n;
    }
    return 0;
}

static void *handle_conn(void *arg) {
    int fd = (int)(intptr_t)arg;
    int one = 1;
    setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof(one));

    size_t cap = 8192, used = 0;
    char *buf = malloc(cap);
    if (!buf) { close(fd); return NULL; }

    for (;;) {
        char *end = NULL;
        while ((end = memmem(buf, used, "\r\n\r\n", 4)) == NULL) {
            if (used == cap) {
                cap *= 2;
                char *nb = realloc(buf, cap);
                if (!nb) goto done;
                buf = nb;
            }
            ssize_t n = recv(fd, buf + used, cap - used, 0);
            if (n <= 0) goto done;
            used += (size_t)n;
        }

        size_t header_len = (size_t)(end - buf) + 4;
        if (used < 8 || strncmp(buf, "GET ", 4) != 0) {
            send_all(fd, "HTTP/1.1 400 Bad Request\r\nContent-Length: 0\r\nConnection: close\r\n\r\n", 63);
            goto done;
        }
        char *p = buf + 4;
        char *q = p;
        while (q < buf + header_len && *q != ' ') q++;
        size_t path_len = (size_t)(q - p);

        struct response *r = &resp_hello;
        if (path_len >= 6 && strncmp(p, "/large", 6) == 0) r = &resp_large;
        else if (path_len >= 6 && strncmp(p, "/login", 6) == 0) r = &resp_login;
        else if (path_len >= 6 && strncmp(p, "/hello", 6) == 0) r = &resp_hello;

        if (send_all(fd, r->buf, r->len) != 0) goto done;

        used -= header_len;
        if (used) memmove(buf, buf + header_len, used);
    }

done:
    free(buf);
    close(fd);
    return NULL;
}

int main(int argc, char **argv) {
    if (argc < 2) {
        fprintf(stderr, "usage: %s PORT\n", argv[0]);
        return 2;
    }
    int port = atoi(argv[1]);
    signal(SIGPIPE, SIG_IGN);
    build_responses();

    int fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0) { perror("socket"); return 1; }
    int one = 1;
    setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &one, sizeof(one));
    setsockopt(fd, SOL_SOCKET, SO_REUSEPORT, &one, sizeof(one));

    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    addr.sin_port = htons((uint16_t)port);
    if (bind(fd, (struct sockaddr *)&addr, sizeof(addr)) != 0) { perror("bind"); return 1; }
    if (listen(fd, 4096) != 0) { perror("listen"); return 1; }

    for (;;) {
        int c = accept(fd, NULL, NULL);
        if (c < 0) continue;
        pthread_t th;
        pthread_attr_t attr;
        pthread_attr_init(&attr);
        pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED);
        if (pthread_create(&th, &attr, handle_conn, (void *)(intptr_t)c) != 0) {
            close(c);
        }
        pthread_attr_destroy(&attr);
    }
}
