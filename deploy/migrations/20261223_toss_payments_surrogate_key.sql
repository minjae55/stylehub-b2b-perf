-- toss_payments PK를 토스 paymentKey(자연키)에서 대체키 id로 바꾸고, paymentKey는 UNIQUE로 둔다
-- ddl-auto=update는 기존 PK를 바꾸지 못하므로 이미 데이터가 있는 DB에만 직접 실행한다 (새 DB는 엔티티대로 만들어진다)
-- MySQL DDL은 문장마다 커밋되므로 중간에 실패하면 되돌리는 SQL(맨 아래)로 상태를 맞춘다

-- 1) 주문 목록의 기존 FK 제거. Hibernate가 붙인 이름이라 DB마다 찾아서 지운다
SET @fk := (SELECT constraint_name FROM information_schema.key_column_usage
            WHERE table_schema = DATABASE() AND table_name = 'toss_payment_orders'
              AND column_name = 'toss_payment_id' AND referenced_table_name = 'toss_payments');
SET @sql := CONCAT('ALTER TABLE toss_payment_orders DROP FOREIGN KEY ', @fk);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2) 대체키 PK 추가, paymentKey는 UNIQUE
ALTER TABLE toss_payments
    DROP PRIMARY KEY,
    ADD COLUMN id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY FIRST,
    ADD CONSTRAINT uk_toss_payments_toss_payment_id UNIQUE (toss_payment_id);

-- 3) 주문 목록이 새 id를 가리키게 옮긴 뒤 이전 컬럼 제거
ALTER TABLE toss_payment_orders ADD COLUMN payment_id BIGINT NULL FIRST;

UPDATE toss_payment_orders o
    JOIN toss_payments p ON p.toss_payment_id = o.toss_payment_id
SET o.payment_id = p.id;

ALTER TABLE toss_payment_orders
    MODIFY payment_id BIGINT NOT NULL,
    ADD CONSTRAINT fk_toss_payment_orders_payment FOREIGN KEY (payment_id) REFERENCES toss_payments (id),
    DROP COLUMN toss_payment_id;

-- 확인: 0이어야 한다
-- SELECT COUNT(*) FROM toss_payment_orders o LEFT JOIN toss_payments p ON p.id = o.payment_id WHERE p.id IS NULL;

-- 되돌리기
-- ALTER TABLE toss_payment_orders ADD COLUMN toss_payment_id VARCHAR(200) NULL;
-- UPDATE toss_payment_orders o JOIN toss_payments p ON p.id = o.payment_id SET o.toss_payment_id = p.toss_payment_id;
-- ALTER TABLE toss_payment_orders DROP FOREIGN KEY fk_toss_payment_orders_payment, DROP COLUMN payment_id,
--     MODIFY toss_payment_id VARCHAR(200) NOT NULL;
-- ALTER TABLE toss_payments DROP COLUMN id, DROP INDEX uk_toss_payments_toss_payment_id, ADD PRIMARY KEY (toss_payment_id);
-- ALTER TABLE toss_payment_orders ADD FOREIGN KEY (toss_payment_id) REFERENCES toss_payments (toss_payment_id);
