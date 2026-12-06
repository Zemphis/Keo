vector<int> rumourShape(const vector<int>& tellsNext, int start) {
    // Phase 1: slow moves 1 step, fast moves 2, until they meet inside the loop.
    int slow = start, fast = start;
    do {
        slow = tellsNext[slow];
        fast = tellsNext[tellsNext[fast]];
    } while (slow != fast);

    // Phase 2: from start and from the meeting point, step together; they meet at the loop's entrance.
    int tail = 0;
    slow = start;
    while (slow != fast) {
        slow = tellsNext[slow];
        fast = tellsNext[fast];
        tail++;
    }

    // Phase 3: walk once around the loop.
    int loop = 1;
    for (int x = tellsNext[slow]; x != slow; x = tellsNext[x]) loop++;
    return {tail, loop};
}
