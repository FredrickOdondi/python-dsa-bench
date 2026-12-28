// Every lesson: Python code that runs under the tracer, plus a short note.
// `# viz:` comments pick the instruments; without them the bench guesses from names and types.
const py = (strings) => strings[0].replace(/^\n/, "").replace(/\s+$/, "") + "\n";

export const LESSONS = [
  {
    id: "lists",
    section: "Basics",
    title: "Lists and indexing",
    big: "Index O(1) · append O(1) · insert/pop(0) O(n)",
    note: "A Python list is a row of slots. Reading or writing nums[i] jumps straight to a slot. append drops a block on the end, but insert(0, x) has to slide every block one place right.",
    code: py`
# viz: array(nums; i)
nums = [7, 3, 9]
nums.append(5)        # add to the end
nums.insert(0, 1)     # every block shifts right
first = nums[0]
last = nums[-1]
nums[2] = 8           # overwrite one slot
removed = nums.pop(1) # every block after shifts left
total = 0
for i in range(len(nums)):
    total += nums[i]
print("total =", total)
`,
  },
  {
    id: "two-pointers",
    section: "Basics",
    title: "Two pointers: reverse in place",
    big: "O(n) time · O(1) space",
    note: "Two carriages start at opposite ends and walk toward each other, swapping the blocks they stand on. They meet in the middle after n/2 swaps, and no second list is ever made.",
    code: py`
# viz: array(nums; left, right)
nums = [1, 2, 3, 4, 5, 6, 7]
left, right = 0, len(nums) - 1
while left < right:
    nums[left], nums[right] = nums[right], nums[left]
    left += 1
    right -= 1
print(nums)
`,
  },
  {
    id: "sliding-window",
    section: "Basics",
    title: "Sliding window: best sum of k",
    big: "O(n) instead of O(n·k)",
    note: "The window keeps a running sum. Each step one block enters on the right and one leaves on the left, so you never re-add the whole window. The dimmed blocks are outside the window.",
    code: py`
# viz: array(nums; start, end)
nums = [2, 1, 5, 1, 3, 2, 6, 1]
k = 3
window = sum(nums[:k])
best = window
start, end = 0, k - 1
while end + 1 < len(nums):
    end += 1
    window += nums[end] - nums[start]
    start += 1
    best = max(best, window)
print("best sum of", k, "=", best)
`,
  },
  {
    id: "binary-search",
    section: "Searching",
    title: "Binary search",
    big: "O(log n): halves the range every step",
    note: "On a sorted list, look at the middle block. If the target is bigger, everything left of mid is ruled out (dimmed); if smaller, everything right of it. 16 blocks need at most 5 looks.",
    code: py`
# viz: array(nums; lo, hi, mid)
nums = [2, 5, 8, 12, 16, 23, 38, 41, 56, 72, 91]
target = 56
lo, hi = 0, len(nums) - 1
found = -1
while lo <= hi:
    mid = (lo + hi) // 2
    if nums[mid] == target:
        found = mid
        break
    elif nums[mid] < target:
        lo = mid + 1
    else:
        hi = mid - 1
print("found at index", found)
`,
  },
  {
    id: "linear-search",
    section: "Searching",
    title: "Linear search",
    big: "O(n): checks every block in turn",
    note: "With no order to exploit, the only way is to check slots one by one. Compare the number of steps here with binary search.",
    code: py`
# viz: array(nums; i)
nums = [14, 3, 27, 8, 19, 42, 5, 31]
target = 42
found = -1
for i in range(len(nums)):
    if nums[i] == target:
        found = i
        break
print("found at index", found)
`,
  },
  {
    id: "bubble-sort",
    section: "Sorting",
    title: "Bubble sort",
    big: "O(n²) compares · stable · in place",
    note: "Neighbours j and j+1 are compared and swapped if out of order. After each pass the largest remaining block has 'bubbled' to the end, so the next pass can stop one slot earlier.",
    code: py`
# viz: array(nums; j)
nums = [5, 1, 4, 2, 8, 3]
n = len(nums)
for i in range(n - 1):
    for j in range(n - 1 - i):
        if nums[j] > nums[j + 1]:
            nums[j], nums[j + 1] = nums[j + 1], nums[j]
print(nums)
`,
  },
  {
    id: "selection-sort",
    section: "Sorting",
    title: "Selection sort",
    big: "O(n²) compares · only n swaps",
    note: "For each slot i, scan the rest to find the smallest block (min_idx), then swap it into place. Everything left of i is finished.",
    code: py`
# viz: array(nums; i, j, min_idx)
nums = [29, 10, 14, 37, 13, 5]
for i in range(len(nums)):
    min_idx = i
    for j in range(i + 1, len(nums)):
        if nums[j] < nums[min_idx]:
            min_idx = j
    nums[i], nums[min_idx] = nums[min_idx], nums[i]
print(nums)
`,
  },
  {
    id: "insertion-sort",
    section: "Sorting",
    title: "Insertion sort",
    big: "O(n²) worst · O(n) when nearly sorted",
    note: "Take the next block (key) and slide bigger blocks one slot right until the gap is where key belongs, like sorting cards in your hand.",
    code: py`
# viz: array(nums; i, j)
nums = [12, 11, 13, 5, 6, 7]
for i in range(1, len(nums)):
    key = nums[i]
    j = i - 1
    while j >= 0 and nums[j] > key:
        nums[j + 1] = nums[j]
        j -= 1
    nums[j + 1] = key
print(nums)
`,
  },
  {
    id: "merge-sort",
    section: "Sorting",
    title: "Merge sort",
    big: "O(n log n) always · O(n) extra space",
    note: "Split the list in half until pieces have one block, then merge pairs of sorted pieces by repeatedly taking the smaller front block. The weight stack is the call stack: one plate per active call.",
    code: py`
# viz: array(arr) array(merged; i, j)
def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i])
            i += 1
        else:
            merged.append(right[j])
            j += 1
    merged += left[i:] + right[j:]
    return merged

print(merge_sort([38, 27, 43, 3, 9, 82, 10]))
`,
  },
  {
    id: "quick-sort",
    section: "Sorting",
    title: "Quick sort (Lomuto)",
    big: "O(n log n) average · O(n²) worst · in place",
    note: "Pick the last block as pivot. Walk j across the range; every block smaller than the pivot is swapped into the growing left zone ending at i. Finally the pivot drops in between, and each side is sorted the same way.",
    code: py`
# viz: array(nums; lo, hi, i, j)
def quick_sort(nums, lo, hi):
    if lo >= hi:
        return
    pivot = nums[hi]
    i = lo
    for j in range(lo, hi):
        if nums[j] < pivot:
            nums[i], nums[j] = nums[j], nums[i]
            i += 1
    nums[i], nums[hi] = nums[hi], nums[i]
    quick_sort(nums, lo, i - 1)
    quick_sort(nums, i + 1, hi)

nums = [10, 80, 30, 90, 40, 50, 70]
quick_sort(nums, 0, len(nums) - 1)
print(nums)
`,
  },
  {
    id: "stack",
    section: "Stacks and queues",
    title: "Stack: balanced brackets",
    big: "push/pop O(1) · last in, first out",
    note: "Each opening bracket is pushed as a plate on the stack. A closing bracket must match the top plate, which is popped. The string is balanced if the stack ends empty.",
    code: py`
# viz: array(text; i) stack(stack)
text = "{[()()]}"
pairs = {")": "(", "]": "[", "}": "{"}
stack = []
ok = True
for i in range(len(text)):
    ch = text[i]
    if ch in "([{":
        stack.append(ch)          # push
    elif not stack or stack.pop() != pairs[ch]:
        ok = False
        break
print("balanced" if ok and not stack else "not balanced")
`,
  },
  {
    id: "queue",
    section: "Stacks and queues",
    title: "Queue: a ticket line",
    big: "append/popleft O(1) with deque · first in, first out",
    note: "A deque is a conveyor: people join at the back with append and are served from the front with popleft. A plain list's pop(0) would shift every item, so use collections.deque.",
    code: py`
# viz: queue(line)
from collections import deque
line = deque()
for person in ["Ana", "Ben", "Cy"]:
    line.append(person)       # join the back
served = line.popleft()       # serve the front
line.append("Dee")
line.append("Eli")
served = line.popleft()
served = line.popleft()
print("next up:", line[0])
`,
  },
  {
    id: "hash-map",
    section: "Hashing",
    title: "Hash map: counting words",
    big: "get/set O(1) average",
    note: "A dict hashes each key to a bucket number, so finding a key never scans the whole table. Keys that land in the same bucket share it (a collision). The bucket numbers here come from a simple teaching hash.",
    code: py`
# viz: hash(counts)
words = ["to", "be", "or", "not", "to", "be", "is", "it"]
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)
`,
  },
  {
    id: "two-sum",
    section: "Hashing",
    title: "Two sum with a dict",
    big: "O(n) instead of O(n²)",
    note: "For each number, check whether its partner (target − x) is already filed in the cabinet. If not, file x under its index. One pass instead of comparing every pair.",
    code: py`
# viz: array(nums; i) hash(seen)
nums = [3, 8, 11, 4, 7, 15]
target = 15
seen = {}
answer = None
for i in range(len(nums)):
    need = target - nums[i]
    if need in seen:
        answer = (seen[need], i)
        break
    seen[nums[i]] = i
print("indices:", answer)
`,
  },
  {
    id: "set",
    section: "Hashing",
    title: "Set: removing duplicates",
    big: "add / in O(1) average",
    note: "A set is a dict with keys only. Checking 'x in seen' hashes straight to one bucket instead of scanning a list.",
    code: py`
# viz: array(nums; i) hash(seen)
nums = [4, 9, 4, 1, 9, 7, 1, 3]
seen = set()
unique = []
for i in range(len(nums)):
    if nums[i] not in seen:
        seen.add(nums[i])
        unique.append(nums[i])
print(unique)
`,
  },
  {
    id: "linked-list",
    section: "Linked lists",
    title: "Linked list: build and walk",
    big: "insert at head O(1) · find O(n)",
    note: "Each node is a rail car holding a value and a coupler (next) to the following car. There is no index: to reach the 4th car you walk from head, one coupler at a time.",
    code: py`
# viz: linked(head)
class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = None
for v in [40, 30, 20, 10]:
    head = Node(v, head)      # new car at the front

cur = head
total = 0
while cur:
    total += cur.val
    cur = cur.next
print("sum =", total)
`,
  },
  {
    id: "reverse-list",
    section: "Linked lists",
    title: "Reverse a linked list",
    big: "O(n) time · O(1) space",
    note: "Walk the cars with three pointers. At each car, turn its coupler around to point at prev, then advance. Watch the direction arrows on the couplers flip one at a time.",
    code: py`
# viz: linked(head)
class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

head = Node(1, Node(2, Node(3, Node(4))))
prev = None
cur = head
while cur:
    nxt = cur.next
    cur.next = prev           # flip the coupler
    prev = cur
    cur = nxt
head = prev
`,
  },
  {
    id: "recursion",
    section: "Recursion",
    title: "Recursion: factorial",
    big: "Each call waits on the stack for the one above it",
    note: "Every call to fact puts a plate on the call stack holding its own n. The plates pile up until n reaches 1 (the base case), then each returns and its plate lifts off.",
    code: py`
def fact(n):
    if n <= 1:
        return 1
    return n * fact(n - 1)

print(fact(5))
`,
  },
  {
    id: "fibonacci",
    section: "Recursion",
    title: "Recursion tree: Fibonacci",
    big: "Naive O(2ⁿ) · memoised O(n)",
    note: "fib(n) calls fib(n-1) and fib(n-2), so the same values are computed again and again. The memo dict files each answer the first time, and later calls just look it up.",
    code: py`
# viz: hash(memo)
memo = {}
def fib(n):
    if n in memo:
        return memo[n]
    if n < 2:
        return n
    memo[n] = fib(n - 1) + fib(n - 2)
    return memo[n]

print(fib(6))
`,
  },
  {
    id: "bst",
    section: "Trees",
    title: "Binary search tree",
    big: "insert/search O(log n) when balanced",
    note: "Every tile has smaller values hung to its left and larger to its right. Inserting walks down from the root, turning left or right at each tile, until it finds an empty peg.",
    code: py`
# viz: tree(root)
class Node:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    else:
        node.right = insert(node.right, key)
    return node

root = None
for key in [50, 30, 70, 20, 40, 60, 80, 35]:
    root = insert(root, key)
`,
  },
  {
    id: "tree-traversal",
    section: "Trees",
    title: "In-order traversal",
    big: "O(n): visits each tile once",
    note: "In-order means: left subtree, this tile, right subtree. On a BST that reads the keys in sorted order. The lit tile is the call currently running.",
    code: py`
# viz: tree(root) array(out)
class Node:
    def __init__(self, key, left=None, right=None):
        self.key = key
        self.left = left
        self.right = right

root = Node(4, Node(2, Node(1), Node(3)), Node(6, Node(5), Node(7)))
out = []
def inorder(node):
    if node is None:
        return
    inorder(node.left)
    out.append(node.key)
    inorder(node.right)

inorder(root)
print(out)
`,
  },
  {
    id: "heap",
    section: "Heaps",
    title: "Min-heap with heapq",
    big: "push/pop O(log n) · min in O(1)",
    note: "A heap is a list read as a tree: the children of slot i are slots 2i+1 and 2i+2. Every parent is smaller than its children, so the minimum is always h[0]. A push sifts up, a pop sifts down.",
    code: py`
# viz: heap(h)
import heapq
h = []
for x in [9, 4, 7, 1, 8, 2]:
    heapq.heappush(h, x)
smallest = heapq.heappop(h)
smallest = heapq.heappop(h)
heapq.heappush(h, 3)
print(h)
`,
  },
  {
    id: "bfs",
    section: "Graphs",
    title: "Breadth-first search",
    big: "O(V + E) · shortest hops",
    note: "BFS explores in rings: every neighbour of the start, then their neighbours. The queue holds the frontier; visited posts get a collar so nothing is queued twice.",
    code: py`
# viz: graph(graph) queue(queue) hash(visited)
from collections import deque
graph = {
    "A": ["B", "C"], "B": ["A", "D", "E"], "C": ["A", "F"],
    "D": ["B"], "E": ["B", "F"], "F": ["C", "E"],
}
visited = {"A"}
queue = deque(["A"])
order = []
while queue:
    node = queue.popleft()
    order.append(node)
    for nb in graph[node]:
        if nb not in visited:
            visited.add(nb)
            queue.append(nb)
print(order)
`,
  },
  {
    id: "dfs",
    section: "Graphs",
    title: "Depth-first search",
    big: "O(V + E) · goes deep first",
    note: "DFS follows one path as far as it can before backing up. The recursion is the stack: each plate is a post we are still exploring from.",
    code: py`
# viz: graph(graph) hash(visited)
graph = {
    "A": ["B", "C"], "B": ["D", "E"], "C": ["F"],
    "D": [], "E": ["F"], "F": [],
}
visited = set()
order = []
def dfs(node):
    visited.add(node)
    order.append(node)
    for nb in graph[node]:
        if nb not in visited:
            dfs(nb)

dfs("A")
print(order)
`,
  },
  {
    id: "dijkstra",
    section: "Graphs",
    title: "Dijkstra's shortest paths",
    big: "O((V + E) log V) with a heap",
    note: "Always settle the closest unsettled post next, taken from a min-heap of (distance, node). Relaxing an edge means: if going through node is shorter, file the better distance.",
    code: py`
# viz: graph(graph) hash(dist)
import heapq
graph = {
    "A": {"B": 4, "C": 1}, "B": {"D": 1}, "C": {"B": 2, "D": 5},
    "D": {"E": 3}, "E": {},
}
dist = {"A": 0}
pq = [(0, "A")]
while pq:
    d, node = heapq.heappop(pq)
    if d > dist[node]:
        continue
    for nb, w in graph[node].items():
        if d + w < dist.get(nb, 99):
            dist[nb] = d + w
            heapq.heappush(pq, (d + w, nb))
print(dist)
`,
  },
  {
    id: "dp-grid",
    section: "Dynamic programming",
    title: "Grid paths (DP table)",
    big: "O(rows · cols): each cell computed once",
    note: "The number of ways to reach a cell = ways from above + ways from the left. Fill the table row by row and every answer is built from answers already in the plate.",
    code: py`
# viz: grid(dp; r, c)
rows, cols = 4, 5
dp = [[0] * cols for _ in range(rows)]
for r in range(rows):
    for c in range(cols):
        if r == 0 or c == 0:
            dp[r][c] = 1
        else:
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
print("paths:", dp[rows - 1][cols - 1])
`,
  },
  {
    id: "stairs",
    section: "Dynamic programming",
    title: "Climbing stairs (1-D DP)",
    big: "O(n) time · could be O(1) space",
    note: "ways[i] = ways[i-1] + ways[i-2]: you reach step i from one step below or two below. Each block is built from the two blocks before it.",
    code: py`
# viz: array(ways; i)
n = 8
ways = [0] * (n + 1)
ways[0], ways[1] = 1, 1
for i in range(2, n + 1):
    ways[i] = ways[i - 1] + ways[i - 2]
print("ways to climb", n, "steps:", ways[n])
`,
  },
  {
    id: "playground",
    section: "Your code",
    title: "Playground",
    big: "Write anything",
    note: "Write your own Python. Lists become racks, dicts become cabinets, deques become conveyors, objects with .next become rail cars and objects with .left/.right become trees. Add '# viz:' lines to choose exactly what to show.",
    code: py`
# Try it: edit and press Run (or Ctrl/Cmd + Enter)
# viz: array(scores; i) hash(grade)
scores = [88, 72, 95, 64, 79]
grade = {}
for i in range(len(scores)):
    s = scores[i]
    grade[s] = "A" if s >= 90 else "B" if s >= 75 else "C"
scores.sort()
print(scores)
`,
  },
];
