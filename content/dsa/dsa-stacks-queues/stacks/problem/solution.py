def final_load(commands: list[str]) -> int:
    done, undone = [], []  # loads in effect; loads that can be redone
    total = 0
    for cmd in commands:
        if cmd == "undo":
            if done:
                x = done.pop()
                total -= x
                undone.append(x)
        elif cmd == "redo":
            if undone:
                x = undone.pop()
                total += x
                done.append(x)
        else:  # "load X"
            x = int(cmd[5:])
            done.append(x)
            total += x
            undone.clear()  # a new action ends the redo history
    return total
