# Normalization

Vigor's 12 application tables are in Third Normal Form (3NF), with the documented snapshot below. This is a design review of `schema.sql`.

**1NF.** Every column holds one value and no column holds a list. A gym's equipment is rows in `EquipmentInventory`, NEVER a comma-separated list in `OutdoorGyms`. Each table has a primary key.

**2NF.** Only `EquipmentInventory` has a composite key, `(gym_id, equipment_type_id)`. Its non-key columns (`quantity`, `condition_status`, `last_updated`) describe one gym's stock of one equipment type, so they depend on the whole key. The equipment name and description stay in `EquipmentTypes`.

**3NF.** No non-key column depends on another non-key column.
- Municipality details live only in `MunicipalEntities`; `OutdoorGyms` stores just `entity_id`.
- Equipment descriptions live in `EquipmentTypes`, plan descriptions in `SubscriptionPlans`.
- Reviewer names are read from `Users` by join, not copied into `Reviews`.

**Junction table.** Gyms and equipment types are many-to-many. `EquipmentInventory` resolves it and carries the data that belongs to the pair (quantity, condition).

**Intentional exception: price snapshot.** `MunicipalSubscriptions.monthly_price` repeats the plan price at the time of purchase. This is a historical fact, not a duplicate: changing a plan's price later must not rewrite what a municipality agreed to pay. The view `vw_municipal_subscription_summary` reads the snapshot.

**Other deliberate choices.** `MaintenanceUpdates.previous_status` records history, so it is not derived data. `MunicipalSubscriptions.active_entity_id` is a generated column that exists only to enforce one Active subscription per municipality.
