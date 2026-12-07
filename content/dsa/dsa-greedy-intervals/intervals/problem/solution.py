def count_free_slots(bookings: list[list[int]], day_length: int, min_length: int) -> int:
    count = 0
    busy_until = 0  # end of the merged block so far
    for start, end in sorted(bookings):  # by start time
        if start > busy_until and start - busy_until >= min_length:  # free gap before this booking
            count += 1
        busy_until = max(busy_until, end)
    if day_length - busy_until >= min_length:  # free time at the end of the day
        count += 1
    return count
