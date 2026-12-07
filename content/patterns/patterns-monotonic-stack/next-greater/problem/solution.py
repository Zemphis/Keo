def next_shorter(heights: list[int]) -> list[int]:
    answer = [-1] * len(heights)
    waiting = []  # indices still looking for a shorter building; heights increase upward
    for i, h in enumerate(heights):
        while waiting and heights[waiting[-1]] > h:
            answer[waiting.pop()] = h  # building i is the first strictly shorter one
        waiting.append(i)
    return answer
