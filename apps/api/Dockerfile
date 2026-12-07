FROM rust:1.99.1-slim-trixie AS build
WORKDIR /workspace
ENV SQLX_OFFLINE=true
COPY Cargo.toml Cargo.lock rust-toolchain.toml ./
COPY .sqlx ./.sqlx
COPY crates ./crates
COPY apps/api ./apps/api
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    --mount=type=cache,target=/workspace/target \
    cargo build --release --locked -p api --bins \
    && mkdir -p /out \
    && cp target/release/api target/release/migrate target/release/seed /out/

FROM debian:trixie-20261123-slim
COPY --from=build /out/ /usr/local/bin/
USER nobody
ENTRYPOINT []
CMD ["api"]
