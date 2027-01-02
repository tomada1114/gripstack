## slide: full-scan

- heading: Full scans slow down as rows grow
- text: Without an index it can use, the database does a full scan: it reads every row (`Seq Scan` in a PostgreSQL plan). Ten times the rows means ten times the reading.
- figure table: Rows in the table
- figure read: Rows read
- figure rows-10: 10 rows
- figure rows-50: 50 rows
- figure rows-100: 100 rows

## slide: btree

- heading: A B-tree keeps values sorted
- text: A B-tree, the standard index, keeps values sorted. The database narrows down to the right place quickly, so more rows hardly mean more reading.
- figure switch: Value to find
- figure index: B-tree index
- figure table: Table rows

## slide: column-order

- heading: A composite index sorts in column order
- text: An index on several columns sorts by the first, then by the second within equal values, as a phone book sorts first names within a surname.
- figure switch: Search by
- figure first-column: Room (1st column)
- figure second-column: Date (2nd column)
- figure room-a: Room A
- figure room-b: Room B
- figure room-c: Room C
- figure date-1: Apr 1
- figure date-3: Apr 3
- figure date-9: Apr 9
- figure date-18: Apr 18
- figure search-room: Room A
- figure search-both: A, Apr 9
- figure search-date: Only Apr 9
- figure result-room: Reads one contiguous range of the index
- figure result-both: Goes straight to one place in the index
- figure result-date: The matches are scattered, not in one place

## slide: trigram

- heading: For partial matches, use GIN (`pg_trgm`)
- text: A B-tree sorts text from its first character, so it cannot serve `LIKE '%abc%'`. A GIN index built with the `pg_trgm` extension finds rows by any three consecutive characters.
- figure switch: Text to find
- figure pieces: Three-character pieces that the `pg_trgm` extension adds to GIN
- figure omitted: Pieces with padding spaces are not shown.

## slide: write-cost

- heading: Every index slows down writes
- text: Each new row is written to every index too. So do not index every column; choose for the conditions and sort orders you query often.
- figure switch: Number of indexes
- figure table: Table
- figure indexes: Indexes
- figure writes: Places written for one new row
- figure indexes-none: None
- figure indexes-two: Two
- figure indexes-every: Every column
- figure writes-none: 1 place
- figure writes-two: 3 places
- figure writes-every: 7 places

## question: reads-all-rows

- situation: The `users` table has only a B-tree index on `(email)`.
- question: Which one does a full scan?

### option: where-email

- text: `WHERE email = 'a@example.com'`
- reason: It follows the B-tree and reads only the matching row.

### option: where-name

- text: `WHERE name = 'Smith'`
- reason: No index covers `name`, so the whole table is scanned.

### option: order-by-email

- text: `ORDER BY email LIMIT 10`
- reason: The index is already sorted by `email`, so it takes the first 10 entries.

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

## question: read-the-plan

- situation: You run `EXPLAIN` on a slow search in PostgreSQL, and the plan says `Seq Scan`.
- question: What is happening?

### option: every-row

- text: It reads every row in turn
- reason: That is a full scan, common when no index fits. Compare the condition with the indexes you have.

### option: index

- text: It walks an index
- reason: That would be an `Index Scan`.

### option: waiting

- text: It waits for another query
- reason: Waiting, such as for a lock, does not show in a plan.

## challenge: orders-slow

- heading: Orders grew, and searches became slow
- task: Pick one index for each, so that all three tests pass.
- pass: Fast
- fail: Slow
- explanation: Choose an index by the conditions and the sort order of your queries. `(user_id, created_at)` is sorted by date within each member, so the database goes straight to that member's latest orders. It reads the same amount for few orders and for many.
- explanation: For partial matches on the item code, use GIN with `pg_trgm`, which stores every three consecutive characters of the text.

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

- text: `(item)` GIN (`pg_trgm`)
