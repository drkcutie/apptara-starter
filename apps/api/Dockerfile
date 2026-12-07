FROM rust:1.99.1-slim-trixie AS build
WORKDIR /workspace
ENV SQLX_OFFLINE=true
COPY Cargo.toml Cargo.lock rust-toolchain.toml ./
COPY .sqlx ./.sqlx
COPY crates ./crates
COPY apps/api ./apps/api
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/workspace/target \
    cargo build --release --locked -p api -p dev-issuer --bins \
    && mkdir -p /out/api /out/dev-issuer \
    && cp target/release/api target/release/migrate /out/api/ \
    && cp target/release/dev-issuer /out/dev-issuer/

FROM debian:trixie-20261123-slim AS dev-issuer
COPY --from=build /out/dev-issuer/ /usr/local/bin/
USER nobody
ENTRYPOINT []
CMD ["dev-issuer"]

FROM debian:trixie-20261123-slim AS api
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/ca-certificates.crt
COPY --from=build /out/api/ /usr/local/bin/
USER nobody
ENTRYPOINT []
CMD ["api"]
