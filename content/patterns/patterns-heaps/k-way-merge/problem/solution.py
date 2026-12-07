import heapq


def kth_across_shards(shards: list[list[int]], k: int) -> int:
    heads = [(shard[0], s, 0) for s, shard in enumerate(shards) if shard]  # (value, shard, index)
    heapq.heapify(heads)
    value = 0
    for _ in range(k):
        value, s, i = heapq.heappop(heads)
        if i + 1 < len(shards[s]):  # refill from the same shard
            heapq.heappush(heads, (shards[s][i + 1], s, i + 1))
    return value
