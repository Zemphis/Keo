def richest_branch(vals: list[int], left: list[int], right: list[int]) -> int:
    # Iterative post-order (the tree can be a long chain, too deep to recurse): record a pre-order,
    # then process it in reverse, so every child is finished before its parent.
    order = []
    stack = [0]
    while stack:
        u = stack.pop()
        order.append(u)
        if left[u] != -1:
            stack.append(left[u])
        if right[u] != -1:
            stack.append(right[u])
    total = [0] * len(vals)
    best = None
    for u in reversed(order):
        total[u] = vals[u]
        if left[u] != -1:
            total[u] += total[left[u]]
        if right[u] != -1:
            total[u] += total[right[u]]
        if best is None or total[u] > best:  # every branch is considered once
            best = total[u]
    return best
