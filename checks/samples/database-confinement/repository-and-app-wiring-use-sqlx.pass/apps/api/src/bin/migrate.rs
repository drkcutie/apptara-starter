fn main() {
    let pool = sqlx::PgPool::connect_lazy("postgres://localhost/app");
    drop(pool);
}
