# HLD concepts checklist (from sources read)

Source key: PRIMER = https://github.com/donnemartin/system-design-primer (index of topics, fetched); GFG = https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions (fetched); ROADMAP = https://roadmap.sh/questions/system-design (fetched); KICK = https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions (fetched); WCP = https://wecreateproblems.com/interview-questions/system-design-interview-questions (fetched); TI-CACHE = https://www.techinterview.org/post/3233476816/caching-patterns-system-design-interview-cheat-sheet/ (fetched); SEARCH = seen only in search results, not fetched.

## Scalability
- [ ] Vertical vs horizontal scaling. Vertical adds CPU/RAM to one box; horizontal adds machines. Source: https://roadmap.sh/questions/system-design
- [ ] Latency vs throughput. Time per request versus requests handled per unit time. Source: https://github.com/donnemartin/system-design-primer
- [ ] Performance vs scalability. Speed of one request versus handling more load. Source: https://github.com/donnemartin/system-design-primer
- [ ] Load balancing. Distributing traffic across servers; covers how failed servers are detected. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Sticky sessions. Pinning a client to one server; trade-off against even distribution. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Auto-scaling. Adding or removing instances based on load metrics. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Sharding and partitioning. Splitting data across nodes; hot partitions are the usual failure. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Consistent hashing. Minimises key movement when nodes join or leave the ring. Source: https://roadmap.sh/questions/system-design

## Storage
- [ ] SQL vs NoSQL. Choose by schema, consistency and access-pattern needs. Source: https://roadmap.sh/questions/system-design
- [ ] Replication (primary/replica). Copies for read scale and availability; replicas can lag. Source: https://github.com/donnemartin/system-design-primer
- [ ] Database indexing. Speeds lookups at the cost of write overhead. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Read replicas. Secondary copies serving reads; replication lag is the risk. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Normalization vs denormalization. Redundancy control against read-optimised duplication. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Write-ahead log. Durability by logging changes before applying them. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Bloom filter. Probabilistic set membership with false positives, no false negatives. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Time-series and columnar storage. Storage layouts for metrics and analytics workloads. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Data partitioning vs sharding. Logical versus physical segmentation of a dataset. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions

## Caching
- [ ] Cache-aside. App reads cache, falls back to DB, then populates cache. Source: https://github.com/donnemartin/system-design-primer
- [ ] Write-through. Writes go to cache and DB together; slower writes, fresher reads. Source: https://github.com/donnemartin/system-design-primer
- [ ] Write-behind (write-back). Writes buffered to DB asynchronously; durability risk. Source: https://github.com/donnemartin/system-design-primer
- [ ] Refresh-ahead. Refresh entries before they expire to avoid miss latency. Source: https://github.com/donnemartin/system-design-primer
- [ ] Cache invalidation. Hardest part; TTL, delete-on-write or event-driven. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Eviction policies (LRU and others). Chosen when the cache is full. Source: https://notes.kodekloud.com/docs/System-Design-For-Beginners/Data-Reads-and-Writes/Interview-ByteTwo-Caching-Questions/page
- [ ] Cache stampede / thundering herd. Many misses on one hot key; mitigate with locks or jitter. Source: https://notes.kodekloud.com/docs/System-Design-For-Beginners/Data-Reads-and-Writes/Interview-ByteTwo-Caching-Questions/page
- [ ] Client, web-server, application and DB caching. Cache layers listed by the primer. Source: https://github.com/donnemartin/system-design-primer
- [ ] CDN caching. Edge caching of static content to cut latency and origin load. Source: https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions
- [ ] Hot-key handling. Single celebrity key overloading one cache node. Source: https://www.techinterview.org/post/3233476816/caching-patterns-system-design-interview-cheat-sheet/

## Messaging
- [ ] Message queues. Asynchronous decoupling between producers and consumers. Source: https://github.com/donnemartin/system-design-primer
- [ ] Task queues. Background job execution with workers. Source: https://github.com/donnemartin/system-design-primer
- [ ] Pub/sub. One message fan-out to many subscribers. Source: https://dev.to/stack_overflowed/top-30-system-design-interview-questions-in-2026-35cc
- [ ] Backpressure. Flow control so producers do not overwhelm consumers. Source: https://github.com/donnemartin/system-design-primer
- [ ] Delivery semantics (at-most, at-least, exactly-once). Duplicates versus loss trade-off. Source: https://www.devglan.com/interview-questions/kafka?set=2
- [ ] Kafka partitions, offsets, consumer groups. Ordering per partition, parallelism per group. Source: https://www.techinterview.org/post/3233477380/kafka-interview-questions/
- [ ] Dead-letter queue. Parks messages that repeatedly fail for inspection. Source: https://fdaytalk.com/rabbitmq-interview-questions-and-answers
- [ ] Event-driven architecture. Services react to published events instead of direct calls. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Outbox pattern. Write event with business row, relay to broker later. Source: https://techinterview.org/system-design-distributed-transactions/ (SEARCH title only)

## Consistency
- [ ] CAP theorem. Under partition, choose consistency or availability. Source: https://www.techinterview.org/post/3233476143/cap-theorem-consistency-interview-answers/
- [ ] PACELC. Extends CAP with latency-versus-consistency when no partition. Source: https://serialkoder.github.io/2025/05/27/pacelc-beyond-cap-latency,-consistency,-and-partition-resilience.html (SEARCH)
- [ ] Strong vs eventual consistency. Read-after-write guarantees versus convergence over time. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Read-your-writes consistency. Users see their own writes after completion. Source: https://www.techinterview.org/post/3233461140/system-design-distributed-transactions-saga/
- [ ] Quorum (R + W > N). Overlapping read and write sets for consistent reads. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Leader election. Nodes agree on one leader; what happens when it fails. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Consensus (Paxos, Raft). Agreement on one state despite node failures. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Distributed locks. Mutual exclusion across servers, with failure and expiry caveats. Source: https://roadmap.sh/questions/system-design
- [ ] Availability patterns and availability in numbers. Replication and fail-over as availability tools. Source: https://github.com/donnemartin/system-design-primer

## Reliability
- [ ] Fault tolerance. Keep working despite component failures. Source: https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions
- [ ] Failover. Automatic switch to a standby replica or server. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Circuit breaker. Stop calling a failing dependency to prevent cascade. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Retries and idempotent retries. Transient failures need safe re-execution. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Cascading failures. One failing service pulls dependents down. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Health checks and heartbeats. Detecting dead nodes via periodic signals and timeouts. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Disaster recovery. Recovery plan and testing for catastrophic failure. Source: https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions
- [ ] Sagas and compensating transactions. Multi-service workflows with undo steps. Source: https://www.techinterview.org/post/3233461140/system-design-distributed-transactions-saga/
- [ ] Idempotency keys. Make retried writes safe to repeat. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions

## Networking
- [ ] DNS. Name resolution and its role in routing traffic. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] TCP vs UDP. Reliable ordered delivery versus low-latency datagrams. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] HTTP vs HTTPS. Plaintext versus TLS-encrypted transport. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] REST vs RPC. Resource-style APIs versus remote procedure calls. Source: https://github.com/donnemartin/system-design-primer
- [ ] Reverse proxy and forward proxy. Server-side versus client-side intermediaries. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] API gateway. Single entry point for routing, auth and limits. Source: https://roadmap.sh/questions/system-design
- [ ] Service discovery. Locating service instances in a dynamic cluster. Source: https://www.geeksforgeeks.org/system-design/high-level-design-hld-interview-questions
- [ ] Synchronous vs asynchronous communication. Blocking calls versus queued messages. Source: https://roadmap.sh/questions/system-design

## Estimation
- [ ] Back-of-envelope estimation. Quick QPS, storage and bandwidth figures, rounded. Source: https://www.educative.io/blog/back-of-envelope-estimation-system-design-interview (SEARCH)
- [ ] Peak QPS. Average daily volume divided by 86,400 seconds, times a peak factor. Source: https://www.educative.io/blog/back-of-envelope-estimation-system-design-interview (SEARCH)
- [ ] Storage estimate. Items times size times retention. Source: https://www.educative.io/blog/back-of-envelope-estimation-system-design-interview (SEARCH)

## Security
- [ ] Authentication and authorization design. Token-based auth and access control across services. Source: https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions
- [ ] Security at every layer. Network, application, data and monitoring controls together. Source: https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions
- [ ] Rate limiting as abuse protection. Caps requests to stop overload and scraping. Source: https://www.aced.io/blog/rate-limiter-system-design
- [ ] Data privacy and GDPR. Consent, protection and accountability for user data. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions
- [ ] Broker security (TLS, SASL, ACLs). Encryption, authentication and authorization for Kafka. Source: https://www.devglan.com/interview-questions/kafka?set=2

## Observability
- [ ] Logging and monitoring. Centralised logs, metrics and alerts for many services. Source: https://roadmap.sh/questions/system-design
- [ ] Observability. Monitor, debug and understand production behaviour. Source: https://interviewkickstart.com/blogs/interview-questions/system-design-interview-questions
- [ ] Consumer lag. Log-end offset minus committed offset per partition. Source: https://www.techinterview.org/post/3233477380/kafka-interview-questions/
- [ ] Centralised logging at scale. Ingest, index and query millions of events per second. Source: https://wecreateproblems.com/interview-questions/system-design-interview-questions

## Step-by-step interview frameworks
- [ ] 4-step: requirements (~5 min), high-level design (~10 min), deep dive (~15-20 min), trade-offs and wrap-up (~5 min). Source: https://spawn08.github.io/system-design-interview/basics/interview_framework
- [ ] 7-step: clarify requirements, estimate scale, high-level architecture, deep dive, scalability and trade-offs, iterate, summarise. Source: https://www.educative.io/blog/step-by-step-framework-to-ace-a-system-design-interview
- [ ] Six-stage flow: requirements, estimates, APIs and data model, high-level design, deep dive, bottlenecks. Source: https://notes.kodekloud.com/docs/System-Design-for-Interview-Prep/The-Interview-Replayed/How-a-Design-Interview-Is-Judged-and-the-Six-Step-Framework/page (SEARCH)
- [ ] Interview question bank by category (HLD case studies). Source: https://github.com/donnemartin/system-design-primer
