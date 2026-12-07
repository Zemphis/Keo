def next_higher_checkpoint(elevation: list[int]) -> list[int]:
    n = len(elevation)
    answer = [-1] * n
    waiting = []  # checkpoints still looking for a higher one; heights non-increasing upward
    for k in range(2 * n):  # two laps: the second lets late checkpoints see early ones
        i = k % n
        while waiting and elevation[waiting[-1]] < elevation[i]:
            answer[waiting.pop()] = i
        if k < n:  # each checkpoint waits once
            waiting.append(i)
    return answer
