## slide: full-scan

- heading: Full scans slow down as rows grow
- text: Without an index it can use, the database does a full scan: it reads every row (Seq Scan in the plan). Ten times the rows means ten times the reading.
- figure rows: Rows read

## slide: column-order

- heading: A composite index sorts in column order
- text: An index on several columns sorts by the first, then by the second within equal values, as a phone book sorts first names within a surname.

## slide: trigram

- heading: For partial matches, use GIN (pg_trgm)
- text: A B-tree sorts from the first character, so it cannot serve `LIKE '%abc%'`. The pg_trgm extension takes overlapping three-character pieces and a GIN index stores them.

## question: phone-book

- situation: A phone book is sorted by surname, then first name.
- question: Which is slow to find?

### option: surname

- text: Everyone named Smith
- reason: Sorted by surname, they are all in one place.

### option: full-name

- text: Mary Smith
- reason: First names are sorted within Smith.

### option: first-name

- text: Everyone called Mary
- reason: They may be under any surname, so you turn every page.

## question: second

- situation: A phone book is sorted by surname, then first name.
- question: Which is slow to find?

### option: surname

- text: Everyone named Smith
- reason: Sorted by surname, they are all in one place.

### option: full-name

- text: Mary Smith
- reason: First names are sorted within Smith.

### option: first-name

- text: Everyone called Mary
- reason: They may be under any surname, so you turn every page.

## question: third

- situation: A phone book is sorted by surname, then first name.
- question: Which is slow to find?

### option: surname

- text: Everyone named Smith
- reason: Sorted by surname, they are all in one place.

### option: full-name

- text: Mary Smith
- reason: First names are sorted within Smith.

### option: first-name

- text: Everyone called Mary
- reason: They may be under any surname, so you turn every page.

## challenge: orders-slow

- heading: Orders grew, and searches became slow
- task: Pick one index for each, so that all three tests pass.
- pass: Fast
- fail: Slow
- explanation: Choose an index by the conditions and the sort order of your queries. `(user_id, created_at)` is sorted by date within each member, so the database goes straight to that member's latest orders. It reads the same amount for few orders and for many.
- explanation: For partial matches on the item code, use GIN with pg_trgm, which stores three-character pieces of the text.

### test: few-orders

- text: A member with few orders sees the latest ones at once

### test: many-orders

- text: So does a member with many orders

### test: partial-item

- text: Searching by part of an item code is instant

### decision: history

- text: Index for the order history, newest first

#### option: user

- text: `(user_id)` B-tree
- reason many-orders: It reads all of that member's orders, then sorts them by date. The more orders, the slower.

#### option: created

- text: `(created_at)` B-tree
- reason few-orders: It walks everyone's orders from the newest until it has enough of this member's. The fewer they have, the more rows it reads.

#### option: user-created

- text: `(user_id, created_at)` B-tree

### decision: item-search

- text: Index for the item search

#### option: btree

- text: `(item)` B-tree
- reason partial-item: A B-tree sorts from the first character, so it cannot serve a partial match. The whole table is scanned.

#### option: trigram

- text: `(item)` GIN (pg_trgm)
