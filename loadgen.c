#define _GNU_SOURCE
#include <arpa/inet.h>
#include <errno.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <pthread.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <time.h>
#include <unistd.h>

#define BUF_SIZE 262144

static uint64_t now_ns(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

struct thread_result {
    uint64_t requests;
    uint64_t errors;
    uint32_t *lat_us;
    size_t lat_len;
    size_t lat_cap;
};

struct thread_arg {
    const char *host;
    int port;
    const char *path;
    const char *cookie;
    uint64_t start_ns;
    uint64_t warmup_ns;
    uint64_t duration_ns;
    struct thread_result *result;
};

struct conn {
    int fd;
    char *buf;
    size_t used;
    int eof;
};

static int connect_to(const char *host, int port) {
    int fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0) return -1;
    int one = 1;
    setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof(one));
    struct timeval tv = { .tv_sec = 10, .tv_usec = 0 };
    setsockopt(fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
    setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));
    struct sockaddr_in addr;
    memset(&addr, 0, sizeof(addr));
    addr.sin_family = AF_INET;
    addr.sin_port = htons((uint16_t)port);
    if (inet_pton(AF_INET, host, &addr.sin_addr) != 1) {
        addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    }
    if (connect(fd, (struct sockaddr *)&addr, sizeof(addr)) != 0) {
        close(fd);
        return -1;
    }
    return fd;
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

static int ensure_read(struct conn *c, size_t need) {
    while (c->used < need) {
        if (c->eof) return -1;
        size_t space = BUF_SIZE - c->used;
        if (space == 0) return -1;
        ssize_t n = recv(c->fd, c->buf + c->used, space, 0);
        if (n <= 0) {
            c->eof = 1;
            return -1;
        }
        c->used += (size_t)n;
    }
    return 0;
}

static char *find_header_end(char *buf, size_t len) {
    if (len < 4) return NULL;
    for (size_t i = 0; i + 3 < len; i++) {
        if (buf[i] == '\r' && buf[i+1] == '\n' && buf[i+2] == '\r' && buf[i+3] == '\n') return buf + i;
    }
    return NULL;
}

static int parse_response(struct conn *c) {
    for (;;) {
        char *end = find_header_end(c->buf, c->used);
        if (end) break;
        if (ensure_read(c, c->used + 1) != 0) return -1;
    }
    char *hdr_end = find_header_end(c->buf, c->used);
    size_t header_len = (size_t)(hdr_end - c->buf) + 4;
    if (header_len < 12) return -1;

    long long content_length = -1;
    int chunked = 0;

    char *line = c->buf;
    char *end_all = hdr_end;
    /* skip status line */
    char *nl = memmem(line, (size_t)(end_all - line) + 2, "\r\n", 2);
    if (!nl) return -1;
    line = nl + 2;
    while (line < end_all) {
        nl = memmem(line, (size_t)(end_all - line) + 2, "\r\n", 2);
        if (!nl) return -1;
        size_t l = (size_t)(nl - line);
        if (l >= 15 && strncasecmp(line, "content-length:", 15) == 0) {
            content_length = strtoll(line + 15, NULL, 10);
        } else if (l >= 18 && strncasecmp(line, "transfer-encoding:", 18) == 0) {
            if (memmem(line + 18, l - 18, "chunked", 7)) chunked = 1;
        }
        line = nl + 2;
    }

    if (chunked) {
        size_t pos = header_len;
        for (;;) {
            /* need a chunk size line */
            for (;;) {
                char *p = memmem(c->buf + pos, c->used - pos, "\r\n", 2);
                if (p) break;
                if (ensure_read(c, c->used + 1) != 0) return -1;
                if (c->used >= BUF_SIZE) return -1;
            }
            char *p = memmem(c->buf + pos, c->used - pos, "\r\n", 2);
            if (!p) return -1;
            char hex[32];
            size_t n = (size_t)(p - (c->buf + pos));
            if (n >= sizeof(hex)) return -1;
            memcpy(hex, c->buf + pos, n);
            hex[n] = 0;
            unsigned long long sz = strtoull(hex, NULL, 16);
            pos = (size_t)(p - c->buf) + 2;
            if (sz == 0) {
                /* consume trailers through blank line */
                for (;;) {
                    char *tr = memmem(c->buf + pos, c->used - pos, "\r\n\r\n", 4);
                    if (tr) {
                        pos = (size_t)(tr - c->buf) + 4;
                        break;
                    }
                    if (pos + 2 <= c->used && c->buf[pos] == '\r' && c->buf[pos+1] == '\n') {
                        pos += 2;
                        break;
                    }
                    if (ensure_read(c, c->used + 1) != 0) return -1;
                    if (c->used >= BUF_SIZE) return -1;
                }
                break;
            }
            if (ensure_read(c, pos + sz + 2) != 0) return -1;
            pos += sz + 2;
        }
        size_t total = pos;
        c->used -= total;
        if (c->used) memmove(c->buf, c->buf + total, c->used);
        return 0;
    }

    if (content_length < 0) {
        /* no body framing: read until close */
        for (;;) {
            if (ensure_read(c, c->used + 1) != 0) {
                size_t total = c->used;
                c->used = 0;
                return total ? 0 : -1;
            }
        }
    }

    size_t total = header_len + (size_t)content_length;
    if (ensure_read(c, total) != 0) return -1;
    c->used -= total;
    if (c->used) memmove(c->buf, c->buf + total, c->used);
    return 0;
}

static void push_latency(struct thread_result *r, uint32_t us) {
    if (r->lat_len == r->lat_cap) {
        size_t ncap = r->lat_cap ? r->lat_cap * 2 : 4096;
        uint32_t *n = realloc(r->lat_us, ncap * sizeof(uint32_t));
        if (!n) return;
        r->lat_us = n;
        r->lat_cap = ncap;
    }
    r->lat_us[r->lat_len++] = us;
}

static void *thread_main(void *arg) {
    struct thread_arg *a = (struct thread_arg *)arg;
    struct thread_result *r = a->result;

    char req[4096];
    int req_len;
    if (a->cookie && a->cookie[0]) {
        req_len = snprintf(req, sizeof(req),
            "GET %s HTTP/1.1\r\nHost: %s:%d\r\nConnection: keep-alive\r\nCookie: %s\r\n\r\n",
            a->path, a->host, a->port, a->cookie);
    } else {
        req_len = snprintf(req, sizeof(req),
            "GET %s HTTP/1.1\r\nHost: %s:%d\r\nConnection: keep-alive\r\n\r\n",
            a->path, a->host, a->port);
    }

    uint64_t warm_end = a->start_ns + a->warmup_ns;
    uint64_t end_time = warm_end + a->duration_ns;

    /* wait until start */
    while (now_ns() < a->start_ns) { }

    struct conn c;
    memset(&c, 0, sizeof(c));
    c.fd = -1;
    c.buf = malloc(BUF_SIZE);
    if (!c.buf) return NULL;

    for (;;) {
        uint64_t t0 = now_ns();
        if (t0 >= end_time) break;

        if (c.fd < 0) {
            c.fd = connect_to(a->host, a->port);
            c.used = 0;
            c.eof = 0;
            if (c.fd < 0) {
                r->errors++;
                usleep(1000);
                continue;
            }
        }

        if (send_all(c.fd, req, (size_t)req_len) != 0 || parse_response(&c) != 0) {
            r->errors++;
            close(c.fd);
            c.fd = -1;
            continue;
        }
        uint64_t t1 = now_ns();
        if (t0 >= warm_end && t0 < end_time) {
            uint64_t us = (t1 - t0) / 1000ull;
            if (us > 0xffffffffull) us = 0xffffffffull;
            r->requests++;
            push_latency(r, (uint32_t)us);
        }
    }

    if (c.fd >= 0) close(c.fd);
    free(c.buf);
    return NULL;
}

static int cmp_u32(const void *pa, const void *pb) {
    uint32_t a = *(const uint32_t *)pa;
    uint32_t b = *(const uint32_t *)pb;
    return (a > b) - (a < b);
}

int main(int argc, char **argv) {
    if (argc < 7) {
        fprintf(stderr, "usage: %s HOST PORT THREADS DURATION_SEC WARMUP_SEC PATH [COOKIE]\n", argv[0]);
        return 2;
    }
    const char *host = argv[1];
    int port = atoi(argv[2]);
    int threads = atoi(argv[3]);
    double duration = atof(argv[4]);
    double warmup = atof(argv[5]);
    const char *path = argv[6];
    const char *cookie = argc > 7 ? argv[7] : NULL;
    if (threads < 1 || threads > 4096) return 2;

    signal(SIGPIPE, SIG_IGN);

    pthread_t *ths = calloc((size_t)threads, sizeof(pthread_t));
    struct thread_arg *args = calloc((size_t)threads, sizeof(struct thread_arg));
    struct thread_result *results = calloc((size_t)threads, sizeof(struct thread_result));

    uint64_t start = now_ns() + 300000000ull;
    for (int i = 0; i < threads; i++) {
        args[i].host = host;
        args[i].port = port;
        args[i].path = path;
        args[i].cookie = cookie;
        args[i].start_ns = start;
        args[i].warmup_ns = (uint64_t)(warmup * 1e9);
        args[i].duration_ns = (uint64_t)(duration * 1e9);
        args[i].result = &results[i];
        if (pthread_create(&ths[i], NULL, thread_main, &args[i]) != 0) {
            fprintf(stderr, "pthread_create failed at %d\n", i);
            return 1;
        }
    }
    for (int i = 0; i < threads; i++) pthread_join(ths[i], NULL);

    uint64_t total_req = 0, total_err = 0;
    size_t total_lat = 0;
    for (int i = 0; i < threads; i++) {
        total_req += results[i].requests;
        total_err += results[i].errors;
        total_lat += results[i].lat_len;
    }
    uint32_t *all = malloc((total_lat ? total_lat : 1) * sizeof(uint32_t));
    size_t at = 0;
    for (int i = 0; i < threads; i++) {
        if (results[i].lat_len) {
            memcpy(all + at, results[i].lat_us, results[i].lat_len * sizeof(uint32_t));
            at += results[i].lat_len;
        }
        free(results[i].lat_us);
    }
    qsort(all, total_lat, sizeof(uint32_t), cmp_u32);
    double p50 = 0, p99 = 0, maxms = 0;
    if (total_lat) {
        size_t i50 = (size_t)(total_lat * 0.50);
        size_t i99 = (size_t)(total_lat * 0.99);
        if (i50 >= total_lat) i50 = total_lat - 1;
        if (i99 >= total_lat) i99 = total_lat - 1;
        p50 = all[i50] / 1000.0;
        p99 = all[i99] / 1000.0;
        maxms = all[total_lat - 1] / 1000.0;
    }
    double rps = duration > 0 ? (double)total_req / duration : 0;
    printf("{\"requests\":%llu,\"errors\":%llu,\"duration_s\":%.3f,\"req_per_s\":%.1f,\"p50_ms\":%.3f,\"p99_ms\":%.3f,\"max_ms\":%.3f}\n",
        (unsigned long long)total_req, (unsigned long long)total_err, duration, rps, p50, p99, maxms);
    free(all);
    free(ths);
    free(args);
    free(results);
    return total_err ? 1 : 0;
}
