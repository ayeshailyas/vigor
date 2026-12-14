-- Moves existing subscriptions to paying a month at a time. It only changes data: no tables or columns.
-- Run it once, when deploying the backend that needs it. New databases don't.
--
-- end_date is now the last day a city has paid for, and each subscription has one unpaid invoice for
-- the month after that. Nothing is deleted.
USE vigor;
SET NAMES utf8mb4;
SET time_zone = '+00:00';
START TRANSACTION;

-- Active cities keep their dashboard at least until the end of this month, so nobody is locked out
-- the day this runs.
UPDATE MunicipalSubscriptions s
LEFT JOIN (
  SELECT subscription_id, MAX(billing_period_end) AS paid_until
  FROM Payments WHERE payment_status = 'Successful' GROUP BY subscription_id
) p ON p.subscription_id = s.subscription_id
SET s.end_date = GREATEST(COALESCE(p.paid_until, s.start_date), s.start_date, LAST_DAY(CURRENT_DATE()))
WHERE s.subscription_status = 'Active' AND s.end_date IS NULL;

-- Suspended isn't used any more. These cities stay locked, as Expired, until they pay.
UPDATE MunicipalSubscriptions
SET subscription_status = 'Active', end_date = GREATEST(start_date, CURRENT_DATE() - INTERVAL 1 DAY)
WHERE subscription_status = 'Suspended'
  AND entity_id NOT IN (SELECT entity_id FROM (
    SELECT entity_id FROM MunicipalSubscriptions WHERE subscription_status = 'Active'
  ) AS active_cities);

-- An invoice for each subscription that doesn't have an unpaid one already.
INSERT INTO Payments (subscription_id, amount, payment_status, billing_period_start, billing_period_end)
SELECT s.subscription_id, s.monthly_price, 'Pending',
       IF(s.subscription_status = 'Active', s.end_date + INTERVAL 1 DAY, NULL),
       IF(s.subscription_status = 'Active', s.end_date + INTERVAL 1 MONTH, NULL)
FROM MunicipalSubscriptions s
WHERE s.subscription_status IN ('Active', 'Pending')
  AND NOT EXISTS (
    SELECT 1 FROM Payments p WHERE p.subscription_id = s.subscription_id AND p.payment_status = 'Pending'
  );

INSERT IGNORE INTO schema_migrations (version) VALUES ('009_start_prepaid_billing');
COMMIT;

-- Older records the dashboards don't handle any more. They're left as they are for you to check: failed
-- and refunded payments, and unpaid ones beyond the first for a subscription.
SELECT e.entity_name, p.payment_id, p.amount, p.payment_status, p.billing_period_start, p.billing_period_end
FROM Payments p
JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
JOIN MunicipalEntities e ON e.entity_id = s.entity_id
WHERE p.payment_status IN ('Failed', 'Refunded')
   OR (p.payment_status = 'Pending' AND (
        s.subscription_status NOT IN ('Active', 'Pending')
        OR EXISTS (SELECT 1 FROM Payments f WHERE f.subscription_id = p.subscription_id
                   AND f.payment_status = 'Pending' AND f.payment_id < p.payment_id)))
ORDER BY e.entity_name, p.payment_id;
