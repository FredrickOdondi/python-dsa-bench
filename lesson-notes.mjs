// The full lesson for each topic, shown under the instruments on the Lesson tab.
// Text supports `code` and **bold**. `code` blocks are plain Python.
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");

export const NOTES = {
  lists: {
    idea: [
      "A Python `list` is a dynamic array: one block of memory holding references to your items in order, side by side. Because every slot is the same size, Python can jump straight to slot `i` by arithmetic: start address + i × slot size. That is why `nums[i]` takes the same time whether the list holds 5 items or 5 million.",
      "The list keeps some spare slots at the end. `append` usually just fills the next spare slot. When the spares run out, Python allocates a bigger block (about 1.125× plus a little) and copies everything across. That copy is rare enough that append is **O(1) amortised**: averaged over many appends, each costs a constant amount.",
      "Anything that changes the middle is different. `insert(0, x)` must slide every item one slot right to open a gap, and `pop(0)` must slide every item left to close one. That is O(n) work. On the rack you can watch every block move.",
    ],
    steps: [
      "Create the list: Python reserves slots and fills them left to right.",
      "Read `nums[i]`: jump straight to slot i, no searching.",
      "`append(x)`: drop x into the first free slot at the end.",
      "`insert(i, x)`: shift slots i..end one place right, then write x into slot i.",
      "`pop(i)`: take slot i out, shift everything after it one place left.",
      "Negative indices count from the end: `nums[-1]` is the last slot.",
    ],
    watch: [
      "On `insert(0, 1)` every block slides right: that slide is the O(n) cost.",
      "On `nums[2] = 8` only one block changes height: overwriting is O(1).",
      "The carriage `i` in the loop visits each slot once: a full pass is O(n).",
    ],
    complexity: [["nums[i], nums[i] = x", "O(1)", ""], ["append(x)", "O(1) amortised", ""], ["pop() from the end", "O(1)", ""], ["insert(i, x), pop(i)", "O(n)", "items after i move"], ["x in nums, nums.index(x)", "O(n)", "checks one by one"], ["len(nums)", "O(1)", "stored, not counted"], ["nums[a:b] (slice)", "O(b − a)", "makes a copy"], ["sort()", "O(n log n)", "Timsort"]],
    pitfalls: [
      "`IndexError: list index out of range`: valid indices are 0 to `len(nums) - 1`. A loop `range(len(nums) + 1)` goes one past the end.",
      "Using a list as a queue: `pop(0)` is O(n). Use `collections.deque` and `popleft()`.",
      "`b = a` does not copy: both names point at the same list. Use `a.copy()` or `a[:]`.",
      "`[[0] * 3] * 3` makes three references to the same inner list. Use `[[0] * 3 for _ in range(3)]`.",
      "Changing a list while looping over it skips items. Loop over a copy or build a new list.",
    ],
    use: ["You need items in order and fast access by position.", "You mostly add and remove at the end (it doubles as a stack).", "You will sort, slice or scan the data."],
    tips: [
      ["Loop with the index and the value together:", py`for i, x in enumerate(nums):
    print(i, x)`],
      ["Build a new list in one line with a comprehension:", py`squares = [x * x for x in nums if x > 0]`],
      ["Reverse or copy with slices:", py`backwards = nums[::-1]
copy = nums[:]`],
    ],
    quiz: [
      { q: "Why is `nums[500000]` as fast as `nums[0]`?", options: ["Python caches recent indices", "Slots are equal-sized, so the address is computed directly", "Lists are stored as trees"], answer: 1, why: "A list is a contiguous array, so slot i is at start + i × size: one calculation, no search." },
      { q: "Which is O(n)?", options: ["nums.append(x)", "nums[-1]", "nums.insert(0, x)"], answer: 2, why: "Inserting at the front shifts every existing item one slot to the right." },
      { q: "After `b = a; b.append(9)`, what is in `a`?", options: ["The old contents", "The old contents plus 9", "An error"], answer: 1, why: "`b = a` binds a second name to the same list object; there is only one list." },
    ],
  },

  "two-pointers": {
    idea: [
      "The two-pointer technique keeps two indices into the same sequence and moves them according to a rule, so that one pass does work that would otherwise need nested loops. The pointers can start at opposite ends and walk inward (reversing, palindromes, pair sums in a sorted list) or both start at the left and move at different speeds (removing duplicates, partitioning, fast/slow).",
      "The trick is an **invariant**: a fact that stays true every step. When reversing, everything left of `left` and right of `right` is already in its final place. Each swap extends both finished zones by one, so after n/2 swaps the whole list is done, using O(1) extra memory.",
      "With a sorted list, the two ends also tell you which way to move: if `nums[left] + nums[right]` is too small, only moving `left` right can increase it; too big, move `right` left. Each step rules out a whole row of pairs, which is why pair-sum drops from O(n²) to O(n).",
    ],
    steps: ["Put `left` at 0 and `right` at the last index.", "While `left < right`: do the work for this pair (swap, compare, test a sum).", "Move one or both pointers inward according to the rule.", "Stop when they meet or cross: every pair that matters has been handled."],
    watch: ["The two carriages on separate rails close in from both ends.", "Each swap changes exactly two blocks, the ones under the carriages.", "The loop ends when the carriages pass each other in the middle."],
    complexity: [["Reverse in place", "O(n)", "O(1) extra"], ["Pair sum in a sorted list", "O(n)", "O(1)"], ["Palindrome check", "O(n)", "O(1)"], ["Same with nested loops", "O(n²)", ""]],
    pitfalls: ["`while left <= right` can swap the middle item with itself or process a pair twice: think about whether the middle needs handling.", "Forgetting to move a pointer in one branch gives an infinite loop.", "The sorted-pair-sum trick only works on sorted data."],
    use: ["Reversing or rearranging in place.", "Finding pairs that meet a condition in sorted data.", "Comparing from both ends (palindromes).", "Fast/slow pointers to compact or filter in place."],
    tips: [["Python swaps without a temp variable:", py`nums[left], nums[right] = nums[right], nums[left]`], ["The built-in way (good to know, but practise the manual one):", py`nums.reverse()        # in place
rev = nums[::-1]      # new list`]],
    quiz: [
      { q: "In a sorted list, `nums[left] + nums[right]` is bigger than the target. What next?", options: ["left += 1", "right -= 1", "Restart from 0"], answer: 1, why: "Only a smaller right value can reduce the sum; every pair with this right value is now ruled out." },
      { q: "How much extra memory does in-place reversal use?", options: ["O(1)", "O(n)", "O(log n)"], answer: 0, why: "Just the two index variables, whatever the list size." },
      { q: "Reversing 10 items takes how many swaps?", options: ["10", "5", "9"], answer: 1, why: "Each swap places two items; the pointers meet after n/2 = 5 swaps." },
    ],
  },

  "sliding-window": {
    idea: [
      "A sliding window looks at a run of consecutive items (`nums[start..end]`) and moves it along the list. Instead of recomputing the window from scratch each time, you **update** it: add the item that enters on the right and remove the one that leaves on the left.",
      "For a fixed size k, the naive way sums k numbers at every position: O(n·k). Keeping a running sum makes each slide O(1), so the whole scan is O(n).",
      "Variable-size windows grow on the right until a condition breaks (for example the sum gets too big, or a character repeats), then shrink from the left until it holds again. Each index enters once and leaves once, so this is still O(n) even with an inner `while`.",
    ],
    steps: ["Build the first window (for fixed k: sum the first k items).", "Slide: `end += 1`, add `nums[end]`.", "Remove `nums[start]`, then `start += 1` (for variable windows, repeat while the condition is broken).", "After each slide, update the best answer."],
    watch: ["The dimmed blocks are outside the window; only the lit range counts.", "`start` and `end` only ever move right.", "`window` changes by one addition and one subtraction per step."],
    complexity: [["Fixed window, running sum", "O(n)", "O(1)"], ["Recompute each window", "O(n·k)", ""], ["Variable window (grow/shrink)", "O(n)", "O(1) or O(k) for a set/dict"]],
    pitfalls: ["Off-by-one: a window from `start` to `end` inclusive has `end - start + 1` items.", "Forgetting to subtract the leaving item makes the sum grow forever.", "Variable windows need `while` (not `if`) to shrink far enough."],
    use: ["Best/worst sum or average over k consecutive items.", "Longest/shortest stretch satisfying a condition.", "Counting distinct items in every window (with a dict of counts)."],
    tips: [["Fixed window in a few lines:", py`window = sum(nums[:k])
best = window
for end in range(k, len(nums)):
    window += nums[end] - nums[end - k]
    best = max(best, window)`]],
    quiz: [
      { q: "Why is the variable window O(n) despite a nested while loop?", options: ["The inner loop runs once", "Each index enters and leaves the window at most once", "Python optimises it"], answer: 1, why: "`start` and `end` only move forward, so together they take at most 2n steps." },
      { q: "Window covers indices 3..7 inclusive. How many items?", options: ["4", "5", "7"], answer: 1, why: "end − start + 1 = 7 − 3 + 1 = 5." },
      { q: "Sliding a fixed window one step costs…", options: ["O(1)", "O(k)", "O(n)"], answer: 0, why: "One addition and one subtraction." },
    ],
  },

  "binary-search": {
    idea: [
      "Binary search finds a target in **sorted** data by repeatedly halving the range that could contain it. Look at the middle item: if it is the target, done; if it is smaller, the target can only be to the right, so throw away the left half (and vice versa).",
      "Each look halves the candidates, so n items need about log₂(n) looks: 1,000 items take at most 10 steps, a million take 20. That is the difference between O(log n) and a linear scan's O(n).",
      "The hard part is boundaries. Decide whether `hi` is inclusive (`while lo <= hi`, `hi = mid - 1`) or exclusive (`while lo < hi`, `hi = mid`) and stick to it. The exclusive form also answers 'where would x go?', the lower-bound search behind `bisect_left`.",
    ],
    steps: ["Set `lo = 0`, `hi = len(nums) - 1`.", "While `lo <= hi`: `mid = (lo + hi) // 2`.", "If `nums[mid] == target`, return mid.", "If `nums[mid] < target`, set `lo = mid + 1`; else set `hi = mid - 1`.", "If the loop ends, the target is not there: return -1."],
    watch: ["Blocks outside `lo..hi` dim: they are ruled out for good.", "The `mid` carriage jumps to the middle of what is left.", "Count the steps: 11 blocks need at most 4 looks."],
    complexity: [["Search a sorted list", "O(log n)", "O(1)"], ["Linear search", "O(n)", "O(1)"], ["bisect.bisect_left", "O(log n)", ""], ["Sorting first (if unsorted)", "O(n log n)", ""]],
    pitfalls: ["Using it on unsorted data gives wrong answers silently.", "`lo = mid` (instead of `mid + 1`) with `lo <= hi` can loop forever.", "Mixing inclusive and exclusive `hi` styles causes off-by-one bugs."],
    use: ["Looking up values in sorted data.", "Finding the first item ≥ x (lower bound) or the insert position.", "Binary search on the answer: smallest speed, capacity or size that works."],
    tips: [["The standard library does it for you:", py`import bisect
i = bisect.bisect_left(nums, target)
found = i < len(nums) and nums[i] == target`]],
    quiz: [
      { q: "At most how many looks for 1,024 sorted items?", options: ["10 or 11", "512", "32"], answer: 0, why: "log₂(1024) = 10; with an inclusive range, at most 11 comparisons." },
      { q: "`nums[mid] < target`. What changes?", options: ["hi = mid - 1", "lo = mid + 1", "mid += 1"], answer: 1, why: "Everything at or left of mid is too small." },
      { q: "Binary search needs the data to be…", options: ["Unique", "Sorted", "Numbers only"], answer: 1, why: "The halving rule relies on order; duplicates and strings are fine." },
    ],
  },

  "linear-search": {
    idea: [
      "Linear search checks items one at a time from the start until it finds the target or runs out. It is the simplest search and the only option when data has no order to exploit.",
      "In the worst case (target missing or last) it looks at all n items: O(n). On average it looks at about half. Python's `x in list`, `list.index`, `list.count`, `min` and `max` all work this way.",
      "Its strengths: no preparation, works on any data, and it can stop early. Sorting first so you can binary search only pays off if you search many times.",
    ],
    steps: ["Start at index 0.", "Compare `nums[i]` with the target.", "Match: return i (stop early).", "Otherwise move to i + 1; after the last item, return -1."],
    watch: ["The `i` carriage visits blocks in order.", "Compare the step count with binary search on the same size."],
    complexity: [["Find first match", "O(n) worst, O(1) best", "O(1)"], ["Count all matches", "O(n) always", "O(1)"], ["x in list", "O(n)", ""], ["x in set / dict", "O(1) average", "uses hashing"]],
    pitfalls: ["Searching a list repeatedly inside a loop makes O(n²): put the items in a set first.", "Returning inside the loop too early, before checking every item, when you need all matches."],
    use: ["Small or unsorted data.", "A single search (sorting would cost more).", "Finding min/max or counting in one pass."],
    tips: [["Python one-liners that are linear searches:", py`found = target in items
first = items.index(target)      # ValueError if missing
count = items.count(target)`]],
    quiz: [
      { q: "Searching a list of n items 1,000 times costs about…", options: ["O(n)", "O(1000·n)", "O(log n)"], answer: 1, why: "Each search is O(n). A set makes each lookup O(1)." },
      { q: "Best case for linear search?", options: ["O(1)", "O(log n)", "O(n)"], answer: 0, why: "The target is the first item." },
    ],
  },

  "bubble-sort": {
    idea: [
      "Bubble sort walks the list comparing neighbours and swaps any pair that is out of order. After the first pass the largest item has 'bubbled' to the end; after the second, the second largest is in place, and so on.",
      "It does up to n−1 passes of up to n−1 comparisons: O(n²). It is **stable** (equal items keep their order) and works in place. With an early exit, stopping when a pass makes no swaps, an already sorted list takes just one O(n) pass.",
      "Bubble sort is rarely used in practice, but it is the clearest way to see what an **inversion** is: every swap fixes exactly one out-of-order pair.",
    ],
    steps: ["For pass i = 0 .. n−2:", "For j = 0 .. n−2−i: compare `nums[j]` and `nums[j+1]`.", "If they are out of order, swap them.", "After each pass the last i+1 slots are final; optionally stop if nothing was swapped."],
    watch: ["The `j` carriage sweeps left to right each pass.", "The largest remaining block rides the swaps to the right end.", "Each pass stops one slot earlier than the last."],
    complexity: [["Worst / average", "O(n²)", "O(1)"], ["Best (sorted, with early exit)", "O(n)", ""], ["Swaps made", "= number of inversions", ""], ["Stable", "Yes", ""]],
    pitfalls: ["`range(n)` for the inner loop reads `nums[j + 1]` past the end.", "Not shrinking the inner loop wastes passes over the finished tail."],
    use: ["Teaching and tiny lists.", "Detecting whether a list is already sorted (one pass, no swaps)."],
    tips: [["Early exit:", py`for i in range(n - 1):
    swapped = False
    for j in range(n - 1 - i):
        if nums[j] > nums[j + 1]:
            nums[j], nums[j + 1] = nums[j + 1], nums[j]
            swapped = True
    if not swapped:
        break`]],
    quiz: [
      { q: "After one pass, which item is guaranteed in place?", options: ["The smallest", "The largest", "None"], answer: 1, why: "The largest is carried along by every comparison it wins." },
      { q: "Is bubble sort stable?", options: ["Yes", "No"], answer: 0, why: "It swaps only strictly out-of-order neighbours, so equal items never pass each other." },
    ],
  },

  "selection-sort": {
    idea: [
      "Selection sort builds the sorted list from the left. For each position i it **selects** the smallest item in the unsorted part (i..end) and swaps it into position i.",
      "Finding the minimum scans the rest every time, so it always does about n²/2 comparisons: O(n²) even if the list is already sorted. But it makes at most n−1 swaps, which matters when writing is expensive.",
      "It is **not stable**: the long-distance swap can jump an item past an equal one.",
    ],
    steps: ["For i = 0 .. n−1: assume `min_idx = i`.", "Scan j = i+1 .. n−1; whenever `nums[j] < nums[min_idx]`, set `min_idx = j`.", "Swap `nums[i]` and `nums[min_idx]`.", "Everything left of i+1 is now final."],
    watch: ["The `min_idx` carriage jumps whenever a smaller block is found.", "Only one swap per pass: two blocks change places.", "The left part grows by one finished block each pass."],
    complexity: [["Comparisons", "O(n²) always", ""], ["Swaps", "O(n)", ""], ["Space", "O(1)", "in place"], ["Stable", "No", ""]],
    pitfalls: ["Swapping inside the inner loop turns it into a slower, different sort.", "Starting the inner loop at i instead of i+1 is harmless but wasteful."],
    use: ["When swaps/writes are costly and n is small.", "Partial sorting: the first k passes give the k smallest in order."],
    tips: [["Python's min with a key finds the index directly:", py`min_idx = min(range(i, len(nums)), key=nums.__getitem__)`]],
    quiz: [
      { q: "Selection sort on an already sorted list takes…", options: ["O(n)", "O(n²)", "O(n log n)"], answer: 1, why: "It still scans the rest to confirm each minimum." },
      { q: "Maximum number of swaps for n items?", options: ["n − 1", "n²", "n log n"], answer: 0, why: "One swap per position." },
    ],
  },

  "insertion-sort": {
    idea: [
      "Insertion sort works like sorting playing cards in your hand. The left part is always sorted; take the next item (`key`), shift every bigger item in the sorted part one place right, and drop `key` into the gap.",
      "In the worst case (reverse order) each new item shifts past all the earlier ones: O(n²). But on nearly sorted data each item moves only a little, so it runs close to O(n). That is why real-world sorts like Timsort use insertion sort for short runs.",
      "It is stable, in place and online: it can sort items as they arrive.",
    ],
    steps: ["For i = 1 .. n−1: `key = nums[i]`, `j = i − 1`.", "While `j >= 0` and `nums[j] > key`: `nums[j+1] = nums[j]`, `j -= 1`.", "Place `nums[j+1] = key`.", "Now `nums[0..i]` is sorted."],
    watch: ["Bigger blocks slide right one slot at a time.", "The `key` block lifts out, then drops into the gap.", "On sorted input the inner loop barely runs."],
    complexity: [["Worst / average", "O(n²)", "O(1)"], ["Nearly sorted", "≈ O(n)", ""], ["Shifts", "= number of inversions", ""], ["Stable", "Yes", ""]],
    pitfalls: ["Comparing with `>=` makes it unstable.", "Forgetting `j >= 0` reads `nums[-1]` (the last item) instead of stopping."],
    use: ["Small lists and nearly sorted data.", "Keeping a list sorted as items arrive (see `bisect.insort`)."],
    tips: [["Insert one item into a sorted list:", py`import bisect
bisect.insort(sorted_nums, x)`]],
    quiz: [
      { q: "Best case input for insertion sort?", options: ["Reverse sorted", "Already sorted", "Random"], answer: 1, why: "Each key is already in place, so the inner loop stops immediately." },
      { q: "What does `nums[j + 1] = nums[j]` do?", options: ["Swaps two items", "Shifts an item one place right", "Deletes an item"], answer: 1, why: "It copies right, opening a gap; key is written once at the end." },
    ],
  },

  "merge-sort": {
    idea: [
      "Merge sort is **divide and conquer**: split the list in half, sort each half recursively, then merge the two sorted halves by repeatedly taking the smaller front item.",
      "The splitting goes log₂(n) levels deep, and each level does O(n) merging work in total, so the sort is O(n log n) in every case: best, average and worst. It is stable, but this version uses O(n) extra memory for the merged lists.",
      "The merge step is a two-pointer technique on two sorted lists, and is useful on its own (merging sorted files, counting inversions).",
    ],
    steps: ["If the list has 0 or 1 items, it is sorted: return it (base case).", "Split at `mid = len // 2`; recursively sort `left` and `right`.", "Merge: compare `left[i]` and `right[j]`, append the smaller, advance that pointer.", "Append whatever remains of either half."],
    watch: ["The weight stack shows one plate per active `merge_sort` call: it grows log n deep.", "`merged` fills block by block as `i` and `j` advance.", "Short lists return immediately: those are the base cases."],
    complexity: [["Time (all cases)", "O(n log n)", ""], ["Extra space", "O(n)", "merged lists"], ["Recursion depth", "O(log n)", ""], ["Stable", "Yes (use <=)", ""]],
    pitfalls: ["Using `<` instead of `<=` in the merge breaks stability.", "Forgetting to append the leftovers loses items.", "Missing the base case gives `RecursionError`."],
    use: ["You need guaranteed O(n log n) and stability.", "Sorting linked lists or data too big for memory (external sorting).", "Counting inversions."],
    tips: [["Python's built-in merge of sorted iterables:", py`import heapq
merged = list(heapq.merge(a, b))`]],
    quiz: [
      { q: "How deep does merge sort recurse on 16 items?", options: ["4 levels", "8 levels", "16 levels"], answer: 0, why: "Halving 16 → 8 → 4 → 2 → 1 takes log₂16 = 4 splits." },
      { q: "Worst case time?", options: ["O(n²)", "O(n log n)", "O(n)"], answer: 1, why: "The split is always even, whatever the data." },
    ],
  },

  "quick-sort": {
    idea: [
      "Quick sort also divides and conquers, but does the work before recursing. Pick a **pivot**, partition the list so everything smaller is on its left and everything larger on its right, then sort each side recursively. The pivot is already in its final place.",
      "With good pivots the sides are roughly equal and the sort is O(n log n), usually faster than merge sort in practice because it works in place. With bad pivots, like the last item on an already sorted list, one side is empty every time and it degrades to O(n²). Random or median-of-three pivots avoid that.",
      "Lomuto partition (used here) walks j across the range and keeps a boundary i: everything before i is smaller than the pivot.",
    ],
    steps: ["Choose `pivot = nums[hi]`, set `i = lo`.", "For j = lo .. hi−1: if `nums[j] < pivot`, swap `nums[i]`, `nums[j]` and `i += 1`.", "Swap the pivot into `nums[i]`: it is now final.", "Recurse on `lo..i−1` and `i+1..hi`."],
    watch: ["Blocks smaller than the pivot collect on the left behind `i`.", "After the final swap, the pivot block never moves again.", "The call stack shows each sub-range being sorted."],
    complexity: [["Average", "O(n log n)", "O(log n) stack"], ["Worst (bad pivots)", "O(n²)", "O(n) stack"], ["Stable", "No", ""], ["Quickselect (k-th item)", "O(n) average", ""]],
    pitfalls: ["Always picking the first or last item as pivot is O(n²) on sorted input.", "Off-by-one in the recursive ranges (`i - 1`, `i + 1`) loops forever or skips items."],
    use: ["Fast general-purpose in-place sorting.", "Quickselect: the k-th smallest item without a full sort."],
    tips: [["Random pivot to dodge the worst case:", py`import random
p = random.randint(lo, hi)
nums[p], nums[hi] = nums[hi], nums[p]`]],
    quiz: [
      { q: "After partitioning, where is the pivot?", options: ["At index lo", "In its final sorted position", "At the end"], answer: 1, why: "Everything left is smaller and everything right is not." },
      { q: "When is quick sort O(n²)?", options: ["Always", "When the pivot splits very unevenly every time", "Never"], answer: 1, why: "For example, picking the last item on already sorted data." },
    ],
  },

  stack: {
    idea: [
      "A stack is **last in, first out** (LIFO): you can only add (push) or remove (pop) at the top, like plates on a spring. In Python a list is a perfect stack: `append` pushes and `pop()` pops, both O(1).",
      "Stacks remember 'what's still open'. Matching brackets is the classic case: each opener is pushed, and a closer must match the opener on top. Undo history, the browser back button, depth-first search and the function call stack itself all work this way.",
      "A **monotonic stack** keeps its items in increasing or decreasing order by popping anything that breaks the order. It solves 'next greater element' problems in O(n).",
    ],
    steps: ["Start with an empty list `stack = []`.", "Push: `stack.append(x)`.", "Peek at the top: `stack[-1]` (check it isn't empty first).", "Pop: `x = stack.pop()`.", "Empty check: `if not stack:`."],
    watch: ["Each opener drops a plate onto the guide rods.", "A matching closer lifts the top plate off.", "Only the lit top plate is reachable."],
    complexity: [["push (append)", "O(1)", ""], ["pop()", "O(1)", ""], ["peek stack[-1]", "O(1)", ""], ["search inside", "O(n)", "not what stacks are for"]],
    pitfalls: ["`stack.pop()` or `stack[-1]` on an empty list raises an error: check `if stack:` first.", "`stack.pop(0)` takes from the bottom: that's a queue, and it's O(n)."],
    use: ["Matching pairs (brackets, tags).", "Undo, backtracking and DFS.", "Evaluating expressions (reverse Polish).", "Next greater/smaller element (monotonic stack)."],
    tips: [["Bracket matching core:", py`pairs = {")": "(", "]": "[", "}": "{"}
for ch in text:
    if ch in "([{":
        stack.append(ch)
    elif not stack or stack.pop() != pairs[ch]:
        return False
return not stack`]],
    quiz: [
      { q: "Push 1, 2, 3 then pop twice. What's left?", options: ["[1]", "[3]", "[1, 2]"], answer: 0, why: "Pops remove 3 then 2." },
      { q: "Which data structure does Python use to run function calls?", options: ["A queue", "A stack", "A heap"], answer: 1, why: "Each call pushes a frame; returning pops it." },
    ],
  },

  queue: {
    idea: [
      "A queue is **first in, first out** (FIFO): items join at the back and leave from the front, like a ticket line. Use `collections.deque`: `append` joins the back and `popleft` serves the front, both O(1).",
      "A plain list is a bad queue: `pop(0)` shifts every remaining item left, O(n) per removal. A deque is a double-ended structure built from linked blocks, so both ends are cheap.",
      "Queues drive breadth-first search, task schedulers, buffers between producers and consumers, and sliding-window maximums (with a monotonic deque).",
    ],
    steps: ["`from collections import deque` and `q = deque()`.", "Enqueue: `q.append(x)`.", "Dequeue: `x = q.popleft()`.", "Front without removing: `q[0]`; empty check: `if not q:`."],
    watch: ["Crates join at the left and leave at the stop on the right.", "The lit crate is always the front: the next to be served.", "Nothing jumps the line."],
    complexity: [["append / appendleft", "O(1)", ""], ["pop / popleft", "O(1)", ""], ["q[0], q[-1]", "O(1)", ""], ["q[i] in the middle", "O(n)", ""], ["list.pop(0) (avoid)", "O(n)", ""]],
    pitfalls: ["Using `list.pop(0)` in a loop: quadratic time on big inputs.", "`popleft()` on an empty deque raises `IndexError`."],
    use: ["Processing things in arrival order.", "Breadth-first search.", "Round-robin scheduling (`rotate`).", "Keeping the last k items: `deque(maxlen=k)`."],
    tips: [["A fixed-size history:", py`from collections import deque
recent = deque(maxlen=3)
for x in [1, 2, 3, 4]:
    recent.append(x)      # keeps [2, 3, 4]`]],
    quiz: [
      { q: "append 'a', 'b', 'c' then popleft. What is returned?", options: ["'a'", "'c'", "'b'"], answer: 0, why: "First in, first out." },
      { q: "Why not use `list.pop(0)`?", options: ["It's O(n)", "It doesn't exist", "It's not FIFO"], answer: 0, why: "Every remaining item shifts one slot left." },
    ],
  },

  "hash-map": {
    idea: [
      "A hash map (Python `dict`) stores key → value pairs and finds any key in O(1) on average. It runs the key through a **hash function**, which turns it into a number, and uses that number to pick a slot. Lookup repeats the same calculation and goes straight to that slot instead of searching.",
      "Two keys can land in the same slot: a **collision**. The cabinet shows this as cards sharing a drawer (chaining). CPython actually uses open addressing (probing for the next free slot), but the idea is the same. Keeping the table no more than about 2/3 full keeps collisions rare; when it fills up, Python grows the table and re-files every key.",
      "Keys must be **hashable**: immutable things like numbers, strings and tuples. Lists can't be keys because they could change after being filed.",
    ],
    steps: ["`counts = {}` makes an empty table.", "Insert or overwrite: `counts[key] = value`.", "Read safely: `counts.get(key, 0)`.", "Check: `key in counts`; remove: `del counts[key]` or `counts.pop(key)`.", "Loop: `for key, value in counts.items():`."],
    watch: ["Each new word is filed into the drawer its hash points to.", "The lit card is the one just added or updated.", "Cards sharing a drawer are collisions; lookups still open just one drawer."],
    complexity: [["d[key], key in d", "O(1) average", "O(n) worst"], ["d[key] = value", "O(1) average", ""], ["del d[key]", "O(1) average", ""], ["Iterate all items", "O(n)", ""], ["Resize (rare)", "O(n)", "amortised away"]],
    pitfalls: ["`d[key]` on a missing key raises `KeyError`: use `get` or check `in` first.", "Using a list as a key raises `TypeError: unhashable type`.", "Changing a dict's size while looping over it raises `RuntimeError`."],
    use: ["Counting things.", "Looking up by a name or id.", "Remembering what you've seen (indices, previous answers: memoisation).", "Grouping items by a key."],
    tips: [["Counting made easy:", py`from collections import Counter, defaultdict
counts = Counter(words)            # counts['to'] == 2
groups = defaultdict(list)
for w in words:
    groups[len(w)].append(w)`]],
    quiz: [
      { q: "Why is `key in my_dict` fast?", options: ["It searches with binary search", "The hash points straight at a slot", "Dicts are sorted"], answer: 1, why: "Hash the key, go to that slot: O(1) on average." },
      { q: "Which can be a dict key?", options: ["[1, 2]", "(1, 2)", "{1, 2}"], answer: 1, why: "Tuples are immutable and hashable; lists and sets are not." },
      { q: "`counts.get('x', 0)` when 'x' is missing returns…", options: ["KeyError", "None", "0"], answer: 2, why: "The second argument is the default." },
    ],
  },

  "two-sum": {
    idea: [
      "Two Sum asks for two numbers that add up to a target. Checking every pair is O(n²). The hash-map trick turns it into one pass: for each number x, the partner you need is `target − x`. If that partner is already filed in a dict, you're done; otherwise file x under its index and move on.",
      "This 'have I seen what I need?' pattern trades O(n) memory for speed and appears everywhere: pair sums, pair differences, subarrays that sum to k (with prefix sums), and duplicates within a distance.",
      "Check before you file, so a number isn't paired with itself.",
    ],
    steps: ["`seen = {}` maps value → index.", "For each index i: `need = target − nums[i]`.", "If `need in seen`, return `(seen[need], i)`.", "Otherwise `seen[nums[i]] = i`."],
    watch: ["The cabinet fills as `i` moves right.", "The answer appears the moment the partner is already in a drawer."],
    complexity: [["Hash-map one pass", "O(n)", "O(n)"], ["All pairs", "O(n²)", "O(1)"], ["Sort + two pointers", "O(n log n)", "loses original indices"]],
    pitfalls: ["Filing before checking can pair an item with itself (target 6, value 3).", "Returning values instead of indices when indices are asked for."],
    use: ["Any 'find a complement' question.", "Prefix sums: count subarrays summing to k with a dict of prefix counts."],
    tips: [["Prefix-sum version for subarrays that sum to k:", py`prefix = {0: 1}
total = count = 0
for x in nums:
    total += x
    count += prefix.get(total - k, 0)
    prefix[total] = prefix.get(total, 0) + 1`]],
    quiz: [
      { q: "Target 15, current number 4. What do you look up?", options: ["4", "11", "19"], answer: 1, why: "You need 15 − 4 = 11." },
      { q: "Time and extra space of the dict approach?", options: ["O(n), O(1)", "O(n), O(n)", "O(n²), O(1)"], answer: 1, why: "One pass, and the dict may hold n entries." },
    ],
  },

  set: {
    idea: [
      "A `set` is a hash table with keys and no values. It answers 'is x in here?' in O(1) on average and automatically ignores duplicates.",
      "Sets are unordered: never rely on their printing order. They support maths-style operations: union `a | b`, intersection `a & b`, difference `a - b`, each roughly O(len) of the inputs.",
      "Replacing `x in some_list` with `x in some_set` inside a loop is one of the most common real-world speed-ups: O(n²) becomes O(n).",
    ],
    steps: ["`seen = set()` (note: `{}` is an empty dict).", "`seen.add(x)` files x; adding again changes nothing.", "`x in seen` checks in O(1).", "`seen.discard(x)` removes it if present."],
    watch: ["A repeated value finds its card already in the drawer, so nothing is added.", "Lookups open one drawer, not the whole cabinet."],
    complexity: [["add, remove, in", "O(1) average", ""], ["a | b, a & b, a - b", "O(len(a) + len(b))", ""], ["set(list)", "O(n)", ""], ["Iterate", "O(n)", "no order"]],
    pitfalls: ["`{}` is an empty dict, not a set: use `set()`.", "`set(nums)` loses the original order: build a list alongside it if order matters.", "Sets can't hold lists; use tuples."],
    use: ["Removing duplicates.", "Fast membership tests.", "Visited sets in graph searches.", "Comparing collections (common items, differences)."],
    tips: [["Keep order while removing duplicates:", py`unique = list(dict.fromkeys(nums))`]],
    quiz: [
      { q: "What does `{}` create?", options: ["An empty set", "An empty dict", "An error"], answer: 1, why: "Use `set()` for an empty set." },
      { q: "`len(set([3, 1, 3, 2, 1]))` is…", options: ["5", "3", "2"], answer: 1, why: "Duplicates collapse: {1, 2, 3}." },
    ],
  },

  "linked-list": {
    idea: [
      "A linked list stores items in separate **nodes**. Each node holds a value and a reference (`next`) to the following node; the last node's `next` is `None`. The list is just a reference to the first node: `head`.",
      "There are no indices. To reach the 4th item you start at `head` and follow `next` three times: O(n). In exchange, inserting or removing a node, once you're standing next to it, only re-points one or two references: O(1), with no shifting.",
      "Python's built-in list is an array, not a linked list, but linked lists are the building block of deques, hash-table chains, LRU caches, and many interview questions.",
    ],
    steps: ["Define `class Node` with `val` and `next`.", "Insert at the front: `head = Node(v, head)`, O(1).", "Walk: `cur = head` then `while cur: … cur = cur.next`.", "Delete after `prev`: `prev.next = prev.next.next`.", "Insert after `prev`: `prev.next = Node(v, prev.next)`."],
    watch: ["Each coupler is a `.next` reference; the arrow shows its direction.", "Flags are variables holding a node: watch `cur` walk car by car.", "A flag at the buffer stop holds `None`: the walk is over."],
    complexity: [["Access the k-th item", "O(k)", ""], ["Insert/delete at head", "O(1)", ""], ["Insert/delete after a known node", "O(1)", ""], ["Search", "O(n)", ""], ["Append at tail (no tail pointer)", "O(n)", "O(1) with a tail pointer"]],
    pitfalls: ["`AttributeError: 'NoneType' object has no attribute 'next'`: you walked off the end. Check `cur` (or `cur.next`) before using it.", "Losing the rest of the list by re-pointing `next` before saving it.", "Forgetting the empty-list case (`head is None`)."],
    use: ["Frequent inserts/removes in the middle when you already hold the node.", "Queues and deques, LRU caches.", "When you never need random access."],
    tips: [["A dummy node removes head special-cases:", py`dummy = Node(0, head)
prev = dummy
# ... edit prev.next freely ...
head = dummy.next`]],
    quiz: [
      { q: "Getting the 100th item of a linked list costs…", options: ["O(1)", "O(100)", "O(log n)"], answer: 1, why: "You follow 99 `next` references from head." },
      { q: "What marks the end of the list?", options: ["next is None", "val is 0", "next points to head"], answer: 0, why: "The last node's `next` is None." },
    ],
  },

  "reverse-list": {
    idea: [
      "Reversing a linked list means turning every `next` reference around. You walk the list once with three pointers: `prev` (the already-reversed part), `cur` (the node being flipped) and `nxt` (the rest, saved before you break the link).",
      "Each step: save `nxt = cur.next`, flip `cur.next = prev`, then advance `prev = cur` and `cur = nxt`. When `cur` is `None`, `prev` is the new head. O(n) time, O(1) extra space.",
      "The same pointer-juggling solves many problems: reversing part of a list, checking palindromes, reordering, and fast/slow pointer tricks like finding the middle or detecting a cycle.",
    ],
    steps: ["`prev = None`, `cur = head`.", "While `cur`: `nxt = cur.next`.", "`cur.next = prev` (flip).", "`prev = cur`, `cur = nxt` (advance).", "Return `prev` as the new head."],
    watch: ["One coupler arrow flips each round.", "Halfway through, there are two chains: `prev`'s reversed part and `cur`'s untouched part.", "At the end the cars glide into reversed order."],
    complexity: [["Iterative reverse", "O(n)", "O(1)"], ["Recursive reverse", "O(n)", "O(n) call stack"], ["Find middle (fast/slow)", "O(n)", "O(1)"]],
    pitfalls: ["Flipping before saving `nxt` loses the rest of the list.", "Returning `head` instead of `prev` returns the old first node, now the last.", "Recursive versions hit `RecursionError` on long lists (default limit ~1000)."],
    use: ["Reversing in place.", "Palindrome checks (reverse the second half).", "Problems that need the list read backwards."],
    tips: [["Fast/slow pointers find the middle:", py`slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
# slow is the middle`]],
    quiz: [
      { q: "Why save `nxt` before flipping?", options: ["For speed", "Flipping `cur.next` loses the only path to the rest", "Python requires it"], answer: 1, why: "After `cur.next = prev`, nothing else points to the remaining nodes." },
      { q: "When the loop ends, the new head is…", options: ["cur", "prev", "head"], answer: 1, why: "`cur` is None; `prev` is the last node visited." },
    ],
  },

  recursion: {
    idea: [
      "A recursive function solves a problem by calling itself on a smaller version of the same problem. Every recursive function needs a **base case**, an input small enough to answer directly, and a **recursive case** that moves toward it.",
      "Each call gets its own frame with its own variables, pushed onto the **call stack**. `fact(5)` waits for `fact(4)`, which waits for `fact(3)`, down to the base case. Then the answers return back up, multiplying as they go. The weight stack shows exactly this.",
      "Recursion depth costs memory (O(depth)), and Python stops at about 1,000 frames with `RecursionError`. Many recursions can be rewritten as loops, but trees, divide-and-conquer and backtracking are far clearer recursively.",
    ],
    steps: ["Write the base case first: `if n <= 1: return 1`.", "Write the recursive case using a smaller input: `return n * fact(n - 1)`.", "Trust the smaller call to be right (the 'leap of faith').", "Check that every path reaches the base case."],
    watch: ["Each call drops a plate holding its own `n`.", "Plates stack up until `n == 1`.", "On the way back each plate shows its return value and lifts off."],
    complexity: [["fact(n)", "O(n)", "O(n) stack"], ["Each call", "O(1) work here", ""], ["Python's default depth limit", "~1000 frames", ""]],
    pitfalls: ["No base case, or one that's never reached: `RecursionError: maximum recursion depth exceeded`.", "Forgetting `return` on the recursive call returns `None`.", "Recursing on the same size instead of a smaller one."],
    use: ["Problems defined in terms of smaller copies (factorial, power, permutations).", "Trees and nested structures (folders, JSON).", "Divide and conquer, backtracking."],
    tips: [["Fast power halves the work each call: O(log n):", py`def power(b, e):
    if e == 0:
        return 1
    half = power(b, e // 2)
    return half * half * (b if e % 2 else 1)`]],
    quiz: [
      { q: "What stops a recursion?", options: ["The base case", "A for loop", "Python automatically"], answer: 0, why: "Without one it recurses until RecursionError." },
      { q: "How many frames are on the stack at the deepest point of fact(5)?", options: ["1", "5", "120"], answer: 1, why: "fact(5) → fact(4) → … → fact(1): five frames (plus main)." },
    ],
  },

  fibonacci: {
    idea: [
      "Naive `fib(n) = fib(n-1) + fib(n-2)` recomputes the same values again and again: `fib(30)` makes over 1.6 million calls. The call tree doubles at every level, so it is O(2ⁿ).",
      "**Memoisation** stores each answer the first time it's computed (here in the `memo` dict) and returns it instantly next time. Each `fib(k)` is then computed once, so the total work becomes O(n). This is top-down **dynamic programming**.",
      "The same result can be built bottom-up with a loop from 0 to n, which needs no recursion at all and only two variables.",
    ],
    steps: ["Check the memo first: `if n in memo: return memo[n]`.", "Handle the base cases: `fib(0) = 0`, `fib(1) = 1`.", "Compute from smaller answers and store: `memo[n] = fib(n-1) + fib(n-2)`.", "Return `memo[n]`."],
    watch: ["Cards appear in the memo cabinet as each value is first computed.", "Later calls stop right away at the memo check: no deeper plates.", "The call stack never gets deeper than n."],
    complexity: [["Naive recursion", "O(2ⁿ)", "O(n) stack"], ["Memoised", "O(n)", "O(n)"], ["Bottom-up loop", "O(n)", "O(1)"]],
    pitfalls: ["Storing in the memo but not returning from it (or checking it after recursing).", "A default argument `memo={}` is shared between calls: handy, but surprising.", "Deep recursion for big n: use the loop version."],
    use: ["Any recursion whose subproblems repeat (overlapping subproblems).", "Counting ways, best scores, decodings."],
    tips: [["Python can memoise for you:", py`from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)`]],
    quiz: [
      { q: "Why is naive fib slow?", options: ["Addition is slow", "It recomputes the same subproblems many times", "Recursion is always slow"], answer: 1, why: "fib(n-2) is computed inside fib(n-1) and again directly." },
      { q: "With memoisation, fib(n) is…", options: ["O(2ⁿ)", "O(n)", "O(log n)"], answer: 1, why: "Each value 0..n is computed once." },
    ],
  },

  bst: {
    idea: [
      "A binary search tree keeps the binary-search rule in its shape: for every node, everything in the **left** subtree is smaller and everything in the **right** subtree is larger. Searching starts at the root and goes left or right at each node, discarding a whole subtree each step.",
      "On a balanced tree that's O(log n) per search, insert or delete, and the tree stays sorted as you add items. But insertion order matters: inserting already sorted keys builds a straight chain (a 'stick'), and every operation becomes O(n). Self-balancing trees (AVL, red-black) fix this by rotating nodes.",
      "An in-order traversal of a BST visits the keys in sorted order.",
    ],
    steps: ["Search: at each node, go left if key < node.key, right if bigger, stop if equal or None.", "Insert: search for the key; where you fall off (None), attach a new node.", "Min is the leftmost node; max is the rightmost.", "Height = longest root-to-leaf path: it decides the cost."],
    watch: ["Each new tile walks down from the root, turning left or right.", "The lit tile is the node the current `insert` call is looking at.", "The call stack gets one plate per level visited."],
    complexity: [["Search / insert / delete, balanced", "O(log n)", ""], ["Same, degenerate (sorted inserts)", "O(n)", ""], ["In-order traversal", "O(n)", ""], ["Min / max", "O(height)", ""]],
    pitfalls: ["Forgetting `node.left = insert(node.left, key)`: the new node is created but never attached.", "Inserting sorted data makes a chain: shuffle first or use a balanced tree.", "Duplicates: decide which side they go (here, right)."],
    use: ["Keeping data sorted while inserting and deleting.", "Range queries (all keys between lo and hi).", "Floor/ceiling lookups."],
    tips: [["Iterative search (no recursion needed):", py`node = root
while node and node.key != key:
    node = node.left if key < node.key else node.right
found = node is not None`]],
    quiz: [
      { q: "Where is the smallest key?", options: ["The root", "The leftmost node", "A random leaf"], answer: 1, why: "Keep going left until there is no left child." },
      { q: "Inserting 1, 2, 3, 4, 5 in order gives a tree of height…", options: ["3", "5", "1"], answer: 1, why: "Each key goes right of the previous: a chain." },
    ],
  },

  "tree-traversal": {
    idea: [
      "Traversing a tree means visiting every node once. The three depth-first orders differ only in **when** you record the node: **pre-order** (node, left, right) copies or prints structure; **in-order** (left, node, right) gives sorted keys for a BST; **post-order** (left, right, node) deletes or sums subtrees.",
      "Level-order (breadth-first) uses a queue to visit the tree row by row.",
      "Every traversal is O(n) time. The recursive versions use O(height) stack space, the queue version up to O(width).",
    ],
    steps: ["Base case: if the node is None, return.", "In-order: recurse left, record the node, recurse right.", "Pre-order: record, left, right. Post-order: left, right, record.", "Level-order: queue the root; pop a node, record it, queue its children."],
    watch: ["The lit tile is the node the running call is on.", "`out` grows in sorted order during an in-order walk.", "The call stack shows the path from the root to the current node."],
    complexity: [["Any traversal", "O(n)", ""], ["Recursive stack", "O(height)", "O(log n) balanced, O(n) chain"], ["Level-order queue", "O(width)", ""]],
    pitfalls: ["Recording the node in the wrong place gives a different order.", "Not handling `None` children crashes on `None.left`."],
    use: ["Sorted output of a BST (in-order).", "Copying or serialising a tree (pre-order).", "Computing sizes, heights or sums bottom-up (post-order).", "Shortest levels, printing by depth (level-order)."],
    tips: [["One-liners that read like the definitions:", py`def inorder(n):
    return inorder(n.left) + [n.key] + inorder(n.right) if n else []
def preorder(n):
    return [n.key] + preorder(n.left) + preorder(n.right) if n else []`]],
    quiz: [
      { q: "Which order lists a BST's keys sorted?", options: ["Pre-order", "In-order", "Post-order"], answer: 1, why: "Left subtree (smaller), node, right subtree (larger)." },
      { q: "Level-order traversal uses…", options: ["A stack", "A queue", "A heap"], answer: 1, why: "FIFO keeps nodes in row order." },
    ],
  },

  heap: {
    idea: [
      "A **min-heap** keeps the smallest item at the top, always. It's a complete binary tree stored in a plain list: the children of index i are at 2i+1 and 2i+2, and the parent of i is at (i−1)//2. The only rule is that every parent ≤ its children. Siblings can be in any order, so a heap is not fully sorted.",
      "`heappush` puts the new item at the end and **sifts it up**, swapping with its parent while it is smaller. `heappop` takes the root, moves the last item to the top, and **sifts it down**, swapping with the smaller child. Both walk one root-to-leaf path: O(log n).",
      "Python's `heapq` is a min-heap. For a max-heap, push negated values, or `(-priority, item)` tuples.",
    ],
    steps: ["`h = []`; `heapq.heappush(h, x)` adds and sifts up.", "`h[0]` is the smallest, O(1).", "`heapq.heappop(h)` removes it and sifts down.", "`heapq.heapify(list)` turns a list into a heap in O(n)."],
    watch: ["On push, the new tile appears at the bottom and swaps upward.", "On pop, the root leaves and a tile sinks down.", "The rack below is the same list: index 0 is always the root tile."],
    complexity: [["heappush", "O(log n)", ""], ["heappop", "O(log n)", ""], ["peek h[0]", "O(1)", ""], ["heapify", "O(n)", ""], ["k smallest of n (nsmallest)", "O(n log k)", ""]],
    pitfalls: ["Expecting `h` to print sorted: only `h[0]` is guaranteed smallest.", "Modifying `h` with list methods (`append`, `sort`) breaks the heap order.", "Comparing tuples whose second item isn't comparable: add a counter as a tie-breaker."],
    use: ["Priority queues (always handle the most urgent item next).", "Top-k / k smallest.", "Dijkstra's shortest paths.", "Merging k sorted lists; running medians (two heaps)."],
    tips: [["Max-heap and priority queue patterns:", py`import heapq
heapq.heappush(h, -score)          # max-heap via negation
heapq.heappush(pq, (priority, task))
best3 = heapq.nlargest(3, scores)`]],
    quiz: [
      { q: "Children of index 2 are at…", options: ["3 and 4", "5 and 6", "4 and 5"], answer: 1, why: "2i+1 = 5 and 2i+2 = 6." },
      { q: "heappop costs…", options: ["O(1)", "O(log n)", "O(n)"], answer: 1, why: "The replacement sinks one level per swap: at most the height." },
    ],
  },

  bfs: {
    idea: [
      "Breadth-first search explores a graph in rings: first every neighbour of the start, then their neighbours, and so on. A **queue** keeps the frontier in order, and a **visited** set stops you from queueing a node twice (graphs have cycles).",
      "Because nodes are reached in order of distance, the first time BFS reaches a node is along a **shortest path** in number of edges. That is why BFS solves 'fewest moves' problems: mazes, word ladders, social degrees of separation.",
      "Each node is queued once and each edge examined once (twice for undirected graphs): O(V + E).",
    ],
    steps: ["Mark the start visited and queue it.", "While the queue isn't empty: `node = queue.popleft()`.", "For each neighbour not yet visited: mark it visited and queue it (store `dist[nb] = dist[node] + 1` for distances).", "Stop early if you only need one target."],
    watch: ["Collars drop onto posts as nodes are discovered.", "The conveyor holds the frontier in order of distance.", "The lit cord is the edge being examined."],
    complexity: [["Time", "O(V + E)", ""], ["Space", "O(V)", "queue + visited"], ["Shortest path (unweighted)", "O(V + E)", ""]],
    pitfalls: ["Marking nodes visited when popped (instead of when queued) lets duplicates into the queue.", "Using `list.pop(0)` makes BFS slow on big graphs: use deque.", "BFS shortest paths only work when every edge costs the same; otherwise use Dijkstra."],
    use: ["Shortest path in unweighted graphs and grids.", "Level-by-level processing.", "Finding everything reachable."],
    tips: [["Grid neighbours:", py`for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    nr, nc = r + dr, c + dc
    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == ".":
        ...`]],
    quiz: [
      { q: "Why does BFS find shortest paths in unweighted graphs?", options: ["It explores nodes in order of distance", "It sorts the edges", "It tries every path"], answer: 0, why: "All distance-1 nodes come out of the queue before any distance-2 node." },
      { q: "BFS uses which structure for its frontier?", options: ["Stack", "Queue", "Heap"], answer: 1, why: "FIFO keeps the rings in order." },
    ],
  },

  dfs: {
    idea: [
      "Depth-first search follows one path as far as it can before backing up to try the next branch. It's naturally recursive: visit a node, then recursively visit each unvisited neighbour. The call stack remembers where to return.",
      "DFS doesn't find shortest paths, but it is ideal for exploring structure: reachability, counting connected components (islands), detecting cycles, topological ordering and backtracking puzzles.",
      "It's also O(V + E). Recursive DFS can hit Python's recursion limit on large graphs; an explicit stack (list) avoids that.",
    ],
    steps: ["Mark the node visited and record it.", "For each neighbour: if not visited, recurse into it.", "When all neighbours are done, return (backtrack).", "For components: start a new DFS from each still-unvisited node and count the starts."],
    watch: ["The lit post is where the deepest running call is.", "The call stack grows down one path, then shrinks as it backtracks.", "Collars mark visited posts, so cycles don't loop forever."],
    complexity: [["Time", "O(V + E)", ""], ["Space", "O(V)", "visited + stack"], ["Cycle detection (directed)", "O(V + E)", "three colours"]],
    pitfalls: ["Forgetting the visited check: infinite recursion on cycles.", "`RecursionError` on very deep graphs: use an explicit stack.", "For directed cycle detection, 'visited' isn't enough: track 'on the current path'."],
    use: ["Reachability and connected components.", "Cycle detection, topological sort.", "Backtracking (mazes, puzzles, permutations)."],
    tips: [["Iterative DFS with an explicit stack:", py`stack, seen = [start], {start}
while stack:
    node = stack.pop()
    for nb in graph[node]:
        if nb not in seen:
            seen.add(nb)
            stack.append(nb)`]],
    quiz: [
      { q: "DFS explores…", options: ["Nearest nodes first", "One branch fully before the next", "In random order"], answer: 1, why: "It goes deep before going wide." },
      { q: "What prevents DFS looping forever on a cycle?", options: ["The visited set", "The queue", "Sorting neighbours"], answer: 0, why: "A visited node is never entered twice." },
    ],
  },

  dijkstra: {
    idea: [
      "Dijkstra's algorithm finds the cheapest path from a start node to every other node when edges have **non-negative weights** (road lengths, travel times). It always settles the closest unsettled node next, taken from a **min-heap** of `(distance, node)`.",
      "When a node comes off the heap, its distance is final: any other route would have to pass through a node that is already at least as far. From it, **relax** each edge: if `d + w` beats the best known distance to the neighbour, record it and push the new pair.",
      "Old, worse entries stay in the heap; skip them when popped (`if d > dist[node]: continue`). With a binary heap the total is O((V + E) log V).",
    ],
    steps: ["`dist = {start: 0}`, heap `pq = [(0, start)]`.", "Pop the smallest `(d, node)`; skip it if `d > dist[node]` (stale).", "For each `(nb, w)`: if `d + w < dist.get(nb, inf)`, set `dist[nb] = d + w` and push.", "Repeat until the heap is empty (or until the target is popped)."],
    watch: ["The lit post is the node being settled; the lit cord is the edge being relaxed.", "Weight tags sit on the cords.", "The dist cabinet improves as shorter routes are found."],
    complexity: [["With a binary heap", "O((V + E) log V)", ""], ["Space", "O(V + E)", ""], ["Unweighted graph", "use BFS: O(V + E)", ""]],
    pitfalls: ["Negative edge weights break it: use Bellman-Ford.", "Not skipping stale heap entries wastes work (still correct, slower).", "Marking nodes final when pushed instead of when popped gives wrong answers."],
    use: ["Shortest routes on maps and networks.", "Minimum time or cost with non-negative weights.", "Network delay, cheapest flights (with tweaks)."],
    tips: [["Use `float('inf')` for 'not reached yet':", py`INF = float("inf")
if d + w < dist.get(nb, INF):
    dist[nb] = d + w
    heapq.heappush(pq, (d + w, nb))`]],
    quiz: [
      { q: "Which structure picks the next node?", options: ["A queue", "A min-heap", "A stack"], answer: 1, why: "It always needs the closest unsettled node." },
      { q: "Dijkstra fails when edges are…", options: ["Weighted", "Negative", "Directed"], answer: 1, why: "A negative edge could make a settled node cheaper later." },
    ],
  },

  "dp-grid": {
    idea: [
      "Dynamic programming solves a problem by combining answers to smaller **overlapping** subproblems and storing each answer in a table so it's computed once. A grid DP fills a 2-D table where each cell depends on cells already filled: here the cell above and the cell to the left.",
      "To design one, decide: what `dp[r][c]` means (ways to reach this cell), the **recurrence** (`dp[r][c] = dp[r-1][c] + dp[r][c-1]`), the **base cases** (first row and column = 1) and the fill order (row by row, so dependencies are ready).",
      "Each cell takes O(1), so the whole table is O(rows × cols), versus exponential time for trying every path.",
    ],
    steps: ["Create the table: `dp = [[0] * cols for _ in range(rows)]`.", "Fill base cases (first row and column).", "For each other cell, apply the recurrence using finished neighbours.", "The answer is in the last cell (or wherever the definition says)."],
    watch: ["Pucks fill row by row; each grows from its upper and left neighbours.", "The ringed puck is the cell being computed.", "Values grow fast: counting paths is combinatorial."],
    complexity: [["Time", "O(rows × cols)", ""], ["Space", "O(rows × cols)", "O(cols) with one row"], ["Brute-force paths", "O(2^(rows+cols))", ""]],
    pitfalls: ["`[[0] * cols] * rows` shares one row object: all rows change together.", "Filling in the wrong order reads cells that aren't ready.", "Off-by-one with an extra padding row/column."],
    use: ["Counting paths, minimum-cost paths in grids.", "String DP: edit distance, longest common subsequence.", "Knapsack-style choices."],
    tips: [["One-row space saving for unique paths:", py`row = [1] * cols
for _ in range(1, rows):
    for c in range(1, cols):
        row[c] += row[c - 1]
answer = row[-1]`]],
    quiz: [
      { q: "Why fill row by row?", options: ["It looks nicer", "Each cell needs the cell above and the cell to its left first", "Python requires it"], answer: 1, why: "Dependencies must be computed before they're used." },
      { q: "`dp = [[0] * 3] * 3; dp[0][0] = 1`. What is dp[1][0]?", options: ["0", "1", "Error"], answer: 1, why: "All three rows are the same list object." },
    ],
  },

  stairs: {
    idea: [
      "Climbing stairs (1 or 2 steps at a time) is Fibonacci in disguise: the last move onto step i came from step i−1 or i−2, so `ways[i] = ways[i-1] + ways[i-2]`.",
      "This is **bottom-up** DP: start from the base cases and fill a 1-D table upward, so every value you need is already there. No recursion, no call stack.",
      "Because each step only looks back two places, you can keep just two variables instead of the whole list: O(1) space. The same shape solves house robber, minimum coins, Kadane's maximum subarray, and more.",
    ],
    steps: ["Define `ways[i]` = number of ways to reach step i.", "Base cases: `ways[0] = ways[1] = 1`.", "For i from 2 to n: `ways[i] = ways[i-1] + ways[i-2]`.", "Answer: `ways[n]`."],
    watch: ["Each new block is as tall as the two before it combined.", "The `i` carriage only moves forward: each value is computed once."],
    complexity: [["Bottom-up table", "O(n)", "O(n)"], ["Two variables", "O(n)", "O(1)"], ["Naive recursion", "O(2ⁿ)", ""]],
    pitfalls: ["Getting the base cases wrong shifts every answer.", "Table of size n instead of n + 1 causes `IndexError` at `ways[n]`."],
    use: ["Counting ways (steps, decodings, tilings).", "Best choice at each position (house robber, coin change).", "Best run so far (Kadane)."],
    tips: [["Constant space:", py`a, b = 1, 1
for _ in range(n - 1):
    a, b = b, a + b
ways = b`]],
    quiz: [
      { q: "ways[5] with 1- or 2-steps is…", options: ["5", "8", "13"], answer: 1, why: "1, 1, 2, 3, 5, 8 for steps 0..5." },
      { q: "Why is bottom-up DP free of recursion limits?", options: ["It uses a loop", "Python raises the limit", "It's not"], answer: 0, why: "There are no nested calls, just a loop over i." },
    ],
  },

  playground: {
    idea: [
      "The Playground is yours: write any Python and step through it. The bench draws whatever data structures your code builds.",
      "It recognises structures by type and name: lists become racks (with index variables as carriages), `deque`s conveyors, dicts and sets cabinets, objects with `.next` rail cars, objects with `.left`/`.right` pegboard trees, a dict of neighbour lists named `graph` a pin-and-string board, and 2-D lists a grid. Recursion always shows the call stack.",
      "For full control, add a `# viz:` comment line, for example `# viz: array(nums; i, j) hash(seen)` or `# viz: graph(graph) queue(q)`. Use `param=global` (like `array(nums=data)`) to show a global dataset before a function starts.",
    ],
    steps: ["Write code, press Run (Ctrl/⌘+Enter).", "Step with ◀ ▶ or the arrow keys, or press Play.", "Watch the Variables panel: changed values are highlighted.", "Ask the tutor to explain a step or a bug."],
    watch: ["The highlighted line is the one about to run.", "Lit parts are what just changed."],
    complexity: [["Step limit", "1,500 steps", "keeps infinite loops safe"]],
    pitfalls: ["Very large lists are drawn up to 24 items; the Variables panel shows everything.", "`input()` isn't available: put test data in variables."],
    use: ["Experimenting before a practice task.", "Visualising your own algorithms."],
    tips: [["A small template to start from:", py`# viz: array(nums; i, j)
nums = [5, 2, 9, 1]
for i in range(len(nums)):
    for j in range(i + 1, len(nums)):
        if nums[j] < nums[i]:
            nums[i], nums[j] = nums[j], nums[i]
print(nums)`]],
    quiz: [],
  },
};
