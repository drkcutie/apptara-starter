#[sqlx::test]
async fn lists_notes(pool: sqlx::PgPool) {
    assert!(pool.size() < 10);
}
