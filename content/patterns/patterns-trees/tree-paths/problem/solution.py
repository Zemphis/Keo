def longest_zigzag(vals: list[int], left: list[int], right: list[int]) -> int:
    # Iterative post-order: pre-order with a stack, then process in reverse (children before parents).
    order = []
    stack = [0]
    while stack:
        u = stack.pop()
        order.append(u)
        if left[u] != -1:
            stack.append(left[u])
        if right[u] != -1:
            stack.append(right[u])
    down = [1] * len(vals)  # longest zigzag trail starting at u and going down
    best = 1
    for u in reversed(order):
        a = b = 0  # usable trail lengths from the two children (% 2 is never negative in Python)
        if left[u] != -1 and vals[left[u]] % 2 != vals[u] % 2:
            a = down[left[u]]
        if right[u] != -1 and vals[right[u]] % 2 != vals[u] % 2:
            b = down[right[u]]
        down[u] = 1 + max(a, b)
        best = max(best, 1 + a + b)  # trail bending at u
    return best
