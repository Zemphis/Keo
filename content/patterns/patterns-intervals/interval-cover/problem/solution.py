def fewest_clips(clips: list[list[int]], match_length: int) -> int:
    clips = sorted(clips)  # by start time
    covered = 0  # [0, covered] is already covered
    chosen = i = 0
    while covered < match_length:
        farthest = covered
        while i < len(clips) and clips[i][0] <= covered:  # every clip that connects to the covered part
            farthest = max(farthest, clips[i][1])
            i += 1
        if farthest == covered:  # nothing extends the cover: there is a gap
            return -1
        covered = farthest
        chosen += 1
    return chosen
