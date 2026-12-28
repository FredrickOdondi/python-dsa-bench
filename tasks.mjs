// Practice tasks: one dataset, one function to write, tests checked against a reference solution.
// Expected answers are computed at build time by running `solution` (see build.mjs), so they are always right.
//   check: eq (default) | inplace (the first argument after the call) | with_arg (return value and first argument)
//          | sorted | dict | groups | float
//   prep/post: helper names from `setup` applied to the first argument / the result (linked lists, trees).
const py = (s) => String.raw(s).replace(/^\n/, "").replace(/\s+$/, "");

const tasks = [];
const T = (lesson, level, title, spec) => tasks.push({ lesson, level, title, ...spec });

// Shared helpers for linked-list and tree tasks.
const LIST_HELPERS = py`
class Node:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

def build_list(values):          # [1, 2, 3] -> 1 -> 2 -> 3
    head = None
    for v in reversed(values):
        head = Node(v, head)
    return head

def to_list(head):               # 1 -> 2 -> 3 -> [1, 2, 3]
    out = []
    while head:
        out.append(head.val)
        head = head.next
    return out`;

const TREE_HELPERS = py`
class TreeNode:
    def __init__(self, key):
        self.key = key
        self.left = None
        self.right = None

def build_bst(keys):             # inserts keys in order into a BST
    root = None
    for k in keys:
        root = _insert(root, k)
    return root

def _insert(node, k):
    if node is None:
        return TreeNode(k)
    if k < node.key:
        node.left = _insert(node.left, k)
    else:
        node.right = _insert(node.right, k)
    return node`;

// ---------------- Basics: lists ----------------
T("lists", "Warm-up", "Total rainfall", {
  fn: "total_rainfall", viz: "array(mm; i)",
  prompt: "Return the total of all monthly rainfall readings, walking the list with an index. Don't use sum().",
  data: "rainfall: millimetres of rain for each month of one year at a weather station.",
  setup: py`rainfall = [12, 0, 7, 33, 5, 0, 18, 22, 9, 0, 14, 3]`,
  solution: py`
def total_rainfall(mm):
    total = 0
    for i in range(len(mm)):
        total += mm[i]
    return total`,
  call: "print(total_rainfall(rainfall))",
  tests: ["rainfall", "[]", "[42]", "[5, 5, 5, 5]"],
  hint: "Start total at 0, then loop i from 0 to len(mm) - 1 and add mm[i].",
});
T("lists", "Core", "Running maximum", {
  fn: "running_max", viz: "array(temps; i) array(out)",
  prompt: "Return a new list where position i holds the highest temperature seen from day 0 up to day i.",
  data: "daily_high: the highest temperature (°C) on each of 10 days in March.",
  setup: py`daily_high = [14, 17, 15, 19, 18, 22, 21, 20, 23, 16]`,
  solution: py`
def running_max(temps):
    out = []
    best = None
    for i in range(len(temps)):
        if best is None or temps[i] > best:
            best = temps[i]
        out.append(best)
    return out`,
  call: "print(running_max(daily_high))",
  tests: ["daily_high", "[]", "[3, 2, 1]", "[1, 2, 3]", "[-5, -2, -9]"],
  hint: "Keep the best value so far in a variable and append it after looking at each day.",
});
T("lists", "Core", "Rotate a playlist", {
  fn: "rotate_right", viz: "array(songs; i) array(out)",
  prompt: "Return a new list with every song moved k places to the right; songs that fall off the end wrap round to the front. k can be larger than the list.",
  data: "playlist: song ids in play order.",
  setup: py`playlist = [101, 102, 103, 104, 105, 106, 107]`,
  solution: py`
def rotate_right(songs, k):
    n = len(songs)
    if n == 0:
        return []
    k = k % n
    out = [None] * n
    for i in range(n):
        out[(i + k) % n] = songs[i]
    return out`,
  call: "print(rotate_right(playlist, 2))",
  tests: ["playlist, 2", "playlist, 0", "playlist, 7", "playlist, 10", "[], 3", "[1], 5"],
  hint: "The item at index i lands at index (i + k) % n.",
});
T("lists", "Stretch", "Second-highest score", {
  fn: "second_largest", viz: "array(nums; i)",
  prompt: "Return the second-highest distinct value in the list in one pass (no sorting). Return None if there isn't one.",
  data: "quiz_scores: scores out of 50 for a class quiz.",
  setup: py`quiz_scores = [41, 38, 47, 29, 47, 44, 35, 40]`,
  solution: py`
def second_largest(nums):
    first = second = None
    for x in nums:
        if first is None or x > first:
            first, second = x, first
        elif x != first and (second is None or x > second):
            second = x
    return second`,
  call: "print(second_largest(quiz_scores))",
  tests: ["quiz_scores", "[5]", "[]", "[7, 7, 7]", "[1, 2]", "[9, 3, 9, 8]"],
  hint: "Track two variables, first and second. A new maximum pushes the old first down to second.",
});

// ---------------- Basics: two pointers ----------------
T("two-pointers", "Warm-up", "Palindrome phrase", {
  fn: "is_palindrome", viz: "array(text; left, right)",
  prompt: "Return True if the phrase reads the same backwards, ignoring case and anything that isn't a letter or digit. Use two pointers moving inwards.",
  data: "phrases: a few well-known sentences.",
  setup: py`phrases = ["A man, a plan, a canal: Panama", "race a car", "Was it a car or a cat I saw?", "No lemon, no melon"]`,
  solution: py`
def is_palindrome(text):
    left, right = 0, len(text) - 1
    while left < right:
        if not text[left].isalnum():
            left += 1
        elif not text[right].isalnum():
            right -= 1
        elif text[left].lower() != text[right].lower():
            return False
        else:
            left += 1
            right -= 1
    return True`,
  call: "print(is_palindrome(phrases[0]))",
  tests: ["phrases[0]", "phrases[1]", "phrases[2]", "phrases[3]", "''", "'ab'"],
  hint: "Skip characters that fail str.isalnum() on either side before comparing.",
});
T("two-pointers", "Core", "Two prices that hit a budget", {
  fn: "pair_with_sum", viz: "array(prices; left, right)",
  prompt: "prices is sorted. Return the indices (i, j), i < j, of two items whose prices add up exactly to budget, or None. Use two pointers, not nested loops.",
  data: "prices: sorted gift prices in dollars.",
  setup: py`prices = [3, 8, 12, 15, 21, 26, 30, 34, 41]`,
  solution: py`
def pair_with_sum(prices, budget):
    left, right = 0, len(prices) - 1
    while left < right:
        s = prices[left] + prices[right]
        if s == budget:
            return (left, right)
        if s < budget:
            left += 1
        else:
            right -= 1
    return None`,
  call: "print(pair_with_sum(prices, 47))",
  tests: ["prices, 47", "prices, 11", "prices, 75", "prices, 100", "[], 5", "[5], 10"],
  hint: "If the sum is too small, move the left pointer right; if too big, move the right pointer left.",
});
T("two-pointers", "Core", "Move the zero readings", {
  fn: "move_zeros", viz: "array(nums; slow, fast)", check: "inplace",
  prompt: "A sensor logged 0 when it dropped out. Move every 0 to the end of the list in place, keeping the other readings in their original order.",
  data: "readings: one reading per minute; 0 means no signal.",
  setup: py`readings = [4, 0, 7, 0, 0, 3, 9, 0, 5]`,
  solution: py`
def move_zeros(nums):
    slow = 0
    for fast in range(len(nums)):
        if nums[fast] != 0:
            nums[slow], nums[fast] = nums[fast], nums[slow]
            slow += 1`,
  call: "move_zeros(readings)\nprint(readings)",
  tests: ["readings", "[0, 0, 1]", "[1, 2, 3]", "[]", "[0]"],
  hint: "slow marks where the next non-zero belongs; fast scans every slot.",
});
T("two-pointers", "Stretch", "Unique sorted IDs", {
  fn: "dedupe_sorted", viz: "array(ids; slow, fast)",
  prompt: "ids is sorted and may repeat. Return a list of the distinct ids, using a slow and a fast pointer (no set()).",
  data: "badge_ids: sorted badge scans at a door, with repeats.",
  setup: py`badge_ids = [102, 102, 107, 110, 110, 110, 115, 121, 121]`,
  solution: py`
def dedupe_sorted(ids):
    out = []
    for fast in range(len(ids)):
        if fast == 0 or ids[fast] != ids[fast - 1]:
            out.append(ids[fast])
    return out`,
  call: "print(dedupe_sorted(badge_ids))",
  tests: ["badge_ids", "[]", "[1, 1, 1]", "[1, 2, 3]"],
  hint: "Because the list is sorted, a new id is one that differs from the one just before it.",
});

// ---------------- Basics: sliding window ----------------
T("sliding-window", "Warm-up", "Hottest k-day stretch", {
  fn: "max_avg_window", viz: "array(temps; start, end)", check: "float",
  prompt: "Return the highest average temperature over any k consecutive days. Keep a running window sum instead of re-adding k numbers each time.",
  data: "july: daily mean temperature (°C) for 14 days of July.",
  setup: py`july = [24, 26, 23, 29, 31, 30, 27, 25, 28, 33, 34, 32, 26, 24]`,
  solution: py`
def max_avg_window(temps, k):
    window = sum(temps[:k])
    best = window
    for end in range(k, len(temps)):
        window += temps[end] - temps[end - k]
        best = max(best, window)
    return best / k`,
  call: "print(max_avg_window(july, 3))",
  tests: ["july, 3", "july, 1", "july, 7", "july, 14"],
  hint: "When the window slides right, add the new day and subtract the day that left.",
});
T("sliding-window", "Core", "Longest run without repeats", {
  fn: "longest_unique", viz: "array(s; start, end) hash(last)",
  prompt: "Return the length of the longest stretch of the string with no repeated character.",
  data: "codes: product codes scanned on a till.",
  setup: py`codes = ["abcabcbb", "bbbbb", "pwwkew", "dvdf"]`,
  solution: py`
def longest_unique(s):
    last = {}
    start = 0
    best = 0
    for end in range(len(s)):
        ch = s[end]
        if ch in last and last[ch] >= start:
            start = last[ch] + 1
        last[ch] = end
        best = max(best, end - start + 1)
    return best`,
  call: "print(longest_unique(codes[0]))",
  tests: ["codes[0]", "codes[1]", "codes[2]", "codes[3]", "''", "'abcdef'"],
  hint: "Remember where each character was last seen; on a repeat inside the window, jump start past it.",
});
T("sliding-window", "Core", "Shortest stretch to reach a target", {
  fn: "min_window_len", viz: "array(nums; start, end)",
  prompt: "Return the length of the shortest run of consecutive days whose deliveries add up to at least target, or 0 if no run does.",
  data: "parcels: parcels delivered per day.",
  setup: py`parcels = [2, 3, 1, 2, 4, 3, 7, 1, 1, 5]`,
  solution: py`
def min_window_len(nums, target):
    start = 0
    total = 0
    best = 0
    for end in range(len(nums)):
        total += nums[end]
        while total >= target:
            if best == 0 or end - start + 1 < best:
                best = end - start + 1
            total -= nums[start]
            start += 1
    return best`,
  call: "print(min_window_len(parcels, 7))",
  tests: ["parcels, 7", "parcels, 11", "parcels, 100", "parcels, 1", "[], 3"],
  hint: "Grow the window on the right; while it is big enough, record its length and shrink it from the left.",
});
T("sliding-window", "Stretch", "Busy hours", {
  fn: "count_busy_windows", viz: "array(visits; start, end)",
  prompt: "Count how many windows of k consecutive hours had more than limit visitors in total.",
  data: "visits: website visitors per hour over one day (24 values).",
  setup: py`visits = [5, 3, 2, 1, 1, 2, 8, 15, 22, 30, 28, 25, 31, 27, 24, 20, 26, 33, 40, 35, 22, 14, 9, 6]`,
  solution: py`
def count_busy_windows(visits, k, limit):
    if k > len(visits):
        return 0
    window = sum(visits[:k])
    count = 1 if window > limit else 0
    for end in range(k, len(visits)):
        window += visits[end] - visits[end - k]
        if window > limit:
            count += 1
    return count`,
  call: "print(count_busy_windows(visits, 3, 80))",
  tests: ["visits, 3, 80", "visits, 1, 30", "visits, 6, 150", "visits, 24, 0", "[1, 2], 3, 0"],
  hint: "Same running-sum window as the lesson; count instead of taking the max.",
});

// ---------------- Searching ----------------
T("binary-search", "Warm-up", "Find a student ID", {
  fn: "find_index", viz: "array(ids; lo, hi, mid)",
  prompt: "ids is sorted. Return the index of target with binary search, or -1. Don't use in or .index().",
  data: "student_ids: sorted student numbers in one class.",
  setup: py`student_ids = [1003, 1017, 1021, 1048, 1052, 1066, 1079, 1085, 1093, 1104, 1120, 1137]`,
  solution: py`
def find_index(ids, target):
    lo, hi = 0, len(ids) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if ids[mid] == target:
            return mid
        if ids[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
  call: "print(find_index(student_ids, 1085))",
  tests: ["student_ids, 1085", "student_ids, 1003", "student_ids, 1137", "student_ids, 1050", "[], 7"],
  hint: "Compare with the middle item and throw away the half that cannot contain the target.",
});
T("binary-search", "Core", "First score that passes", {
  fn: "first_at_least", viz: "array(scores; lo, hi, mid)",
  prompt: "scores is sorted. Return the index of the first score that is >= cutoff (len(scores) if none). This is a 'lower bound' search.",
  data: "exam_scores: sorted percentage scores from an exam.",
  setup: py`exam_scores = [31, 42, 47, 50, 50, 50, 58, 63, 71, 77, 84, 92]`,
  solution: py`
def first_at_least(scores, cutoff):
    lo, hi = 0, len(scores)
    while lo < hi:
        mid = (lo + hi) // 2
        if scores[mid] < cutoff:
            lo = mid + 1
        else:
            hi = mid
    return lo`,
  call: "print(first_at_least(exam_scores, 50))",
  tests: ["exam_scores, 50", "exam_scores, 0", "exam_scores, 93", "exam_scores, 64", "[], 1"],
  hint: "Keep hi as a possible answer (hi = mid) instead of mid - 1, and stop when lo == hi.",
});
T("binary-search", "Core", "Integer square root", {
  fn: "int_sqrt", viz: "array(nums; lo, hi, mid)",
  prompt: "Return the largest whole number r with r * r <= n, using binary search on r (no ** 0.5 or math).",
  data: "areas: square plot areas in m²; the answer is the side you can fit.",
  setup: py`areas = [0, 1, 8, 16, 99, 1000, 2147395600]`,
  solution: py`
def int_sqrt(n):
    lo, hi = 0, n
    while lo < hi:
        mid = (lo + hi + 1) // 2
        if mid * mid <= n:
            lo = mid
        else:
            hi = mid - 1
    return lo`,
  call: "print(int_sqrt(areas[4]))",
  tests: ["0", "1", "8", "16", "99", "1000", "2147395600"],
  hint: "Search the answer space 0..n. If mid*mid fits, the answer is at least mid.",
});
T("binary-search", "Stretch", "Search a rotated timetable", {
  fn: "search_rotated", viz: "array(nums; lo, hi, mid)",
  prompt: "A sorted list of departure times was rotated (it starts part-way through the day). Return the index of target or -1 in O(log n).",
  data: "departures: minutes after midnight, rotated.",
  setup: py`departures = [900, 960, 1020, 1140, 60, 180, 300, 420, 600, 780]`,
  solution: py`
def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1`,
  call: "print(search_rotated(departures, 300))",
  tests: ["departures, 300", "departures, 900", "departures, 780", "departures, 1000", "[5], 5", "[], 1"],
  hint: "One half around mid is always sorted. Check whether the target lies inside that sorted half.",
});
T("linear-search", "Warm-up", "Count late trains", {
  fn: "count_matches", viz: "array(items; i)",
  prompt: "Return how many times target appears in the list, checking each item once.",
  data: "status_log: the status of each train today.",
  setup: py`status_log = ["on time", "late", "on time", "cancelled", "late", "late", "on time", "late"]`,
  solution: py`
def count_matches(items, target):
    count = 0
    for i in range(len(items)):
        if items[i] == target:
            count += 1
    return count`,
  call: "print(count_matches(status_log, 'late'))",
  tests: ["status_log, 'late'", "status_log, 'cancelled'", "status_log, 'early'", "[], 'late'"],
  hint: "A for loop over the indices and a counter.",
});
T("linear-search", "Core", "Last time a door opened", {
  fn: "find_last", viz: "array(items; i)",
  prompt: "Return the index of the last occurrence of target, or -1. Scan from the end.",
  data: "door_events: which door opened, in time order.",
  setup: py`door_events = ["north", "east", "north", "south", "east", "north", "west"]`,
  solution: py`
def find_last(items, target):
    for i in range(len(items) - 1, -1, -1):
        if items[i] == target:
            return i
    return -1`,
  call: "print(find_last(door_events, 'east'))",
  tests: ["door_events, 'east'", "door_events, 'north'", "door_events, 'west'", "door_events, 'up'", "[], 'x'"],
  hint: "range(len(items) - 1, -1, -1) walks the indices backwards.",
});
T("linear-search", "Core", "Cheapest fuel and where", {
  fn: "min_and_index", viz: "array(prices; i)",
  prompt: "Return (lowest price, index of its first occurrence) without using min(). Return None for an empty list.",
  data: "fuel_prices: price per litre at stations along a road.",
  setup: py`fuel_prices = [1.79, 1.65, 1.71, 1.62, 1.88, 1.62, 1.70]`,
  solution: py`
def min_and_index(prices):
    if not prices:
        return None
    best = 0
    for i in range(1, len(prices)):
        if prices[i] < prices[best]:
            best = i
    return (prices[best], best)`,
  call: "print(min_and_index(fuel_prices))",
  tests: ["fuel_prices", "[3]", "[]", "[5, 4, 3, 2, 1]"],
  hint: "Remember the index of the best value so far; use < (not <=) so the first one wins.",
});

// ---------------- Sorting ----------------
T("bubble-sort", "Warm-up", "Bubble sort the race times", {
  fn: "bubble_sort", viz: "array(nums; j)", check: "inplace",
  prompt: "Sort the list in place, ascending, with bubble sort. Don't call sort() or sorted().",
  data: "race_times: 100 m sprint times in seconds.",
  setup: py`race_times = [11.8, 10.9, 12.4, 11.2, 10.7, 13.1, 11.5]`,
  solution: py`
def bubble_sort(nums):
    n = len(nums)
    for i in range(n - 1):
        for j in range(n - 1 - i):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]`,
  call: "bubble_sort(race_times)\nprint(race_times)",
  tests: ["race_times", "[]", "[1]", "[3, 2, 1]", "[1, 2, 3]", "[5, 1, 5, 1]"],
  hint: "Compare neighbours j and j+1 and swap when they are out of order; repeat n-1 passes.",
});
T("bubble-sort", "Core", "Leaderboard, highest first", {
  fn: "bubble_sort_desc", viz: "array(nums; j)", check: "inplace",
  prompt: "Sort the points in place from highest to lowest. Stop early if a pass makes no swaps.",
  data: "points: league points per team.",
  setup: py`points = [34, 51, 28, 47, 51, 19, 40]`,
  solution: py`
def bubble_sort_desc(nums):
    n = len(nums)
    for i in range(n - 1):
        swapped = False
        for j in range(n - 1 - i):
            if nums[j] < nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
                swapped = True
        if not swapped:
            break`,
  call: "bubble_sort_desc(points)\nprint(points)",
  tests: ["points", "[]", "[9, 8, 7]", "[1, 2, 3, 4]"],
  hint: "Flip the comparison, and keep a swapped flag for each pass.",
});
T("bubble-sort", "Core", "How unsorted is it?", {
  fn: "count_swaps", viz: "array(nums; j)",
  prompt: "Return the number of swaps bubble sort makes to sort the list ascending. Work on a copy so the input isn't changed.",
  data: "queue_numbers: ticket numbers in the order people are standing.",
  setup: py`queue_numbers = [3, 1, 4, 5, 2, 7, 6]`,
  solution: py`
def count_swaps(nums):
    nums = list(nums)
    swaps = 0
    for i in range(len(nums) - 1):
        for j in range(len(nums) - 1 - i):
            if nums[j] > nums[j + 1]:
                nums[j], nums[j + 1] = nums[j + 1], nums[j]
                swaps += 1
    return swaps`,
  call: "print(count_swaps(queue_numbers))",
  tests: ["queue_numbers", "[1, 2, 3]", "[3, 2, 1]", "[]", "[5, 4, 3, 2, 1]"],
  hint: "Run bubble sort on list(nums) and add 1 every time you swap.",
});
T("bubble-sort", "Stretch", "Stable sort of players", {
  fn: "sort_players", viz: "array(players; j)",
  prompt: "players is a list of (name, score). Return a new list sorted by score, highest first, keeping players with equal scores in their original order. Use bubble sort (it is stable).",
  data: "players: (name, score) from a pub quiz.",
  setup: py`players = [("Ana", 7), ("Ben", 9), ("Cy", 7), ("Dee", 10), ("Eli", 9), ("Fay", 4)]`,
  solution: py`
def sort_players(players):
    out = list(players)
    for i in range(len(out) - 1):
        for j in range(len(out) - 1 - i):
            if out[j][1] < out[j + 1][1]:
                out[j], out[j + 1] = out[j + 1], out[j]
    return out`,
  call: "print(sort_players(players))",
  tests: ["players", "[]", "[('x', 1)]", "[('a', 1), ('b', 1), ('c', 2)]"],
  hint: "Only swap when strictly out of order (<), so ties never change places.",
});
T("selection-sort", "Warm-up", "Selection sort the parcels", {
  fn: "selection_sort", viz: "array(nums; i, j, min_idx)", check: "inplace",
  prompt: "Sort the parcel weights ascending, in place, with selection sort.",
  data: "weights_kg: parcel weights in kilograms.",
  setup: py`weights_kg = [4.2, 1.5, 7.8, 0.9, 3.3, 2.1]`,
  solution: py`
def selection_sort(nums):
    for i in range(len(nums)):
        min_idx = i
        for j in range(i + 1, len(nums)):
            if nums[j] < nums[min_idx]:
                min_idx = j
        nums[i], nums[min_idx] = nums[min_idx], nums[i]`,
  call: "selection_sort(weights_kg)\nprint(weights_kg)",
  tests: ["weights_kg", "[]", "[2, 1]", "[1, 1, 1]", "[9, 7, 5, 3]"],
  hint: "For each slot i, find the smallest item to its right and swap it in.",
});
T("selection-sort", "Core", "Three fastest laps", {
  fn: "k_smallest", viz: "array(nums; i, j, min_idx)",
  prompt: "Return the k smallest values in ascending order by running only the first k passes of selection sort on a copy.",
  data: "lap_times: lap times in seconds from a karting session.",
  setup: py`lap_times = [62.4, 59.8, 61.1, 58.9, 60.3, 63.0, 59.1, 60.7]`,
  solution: py`
def k_smallest(nums, k):
    nums = list(nums)
    for i in range(min(k, len(nums))):
        min_idx = i
        for j in range(i + 1, len(nums)):
            if nums[j] < nums[min_idx]:
                min_idx = j
        nums[i], nums[min_idx] = nums[min_idx], nums[i]
    return nums[:k]`,
  call: "print(k_smallest(lap_times, 3))",
  tests: ["lap_times, 3", "lap_times, 1", "lap_times, 0", "[5, 2], 5"],
  hint: "After pass i, the first i+1 items are the smallest, in order.",
});
T("selection-sort", "Stretch", "Words by length", {
  fn: "sort_words", viz: "array(words; i, j, min_idx)",
  prompt: "Return a new list of words sorted by length, and alphabetically when lengths are equal, using selection sort.",
  data: "words: words from a spelling test.",
  setup: py`words = ["pear", "fig", "banana", "kiwi", "apple", "date", "plum"]`,
  solution: py`
def sort_words(words):
    out = list(words)
    for i in range(len(out)):
        m = i
        for j in range(i + 1, len(out)):
            if (len(out[j]), out[j]) < (len(out[m]), out[m]):
                m = j
        out[i], out[m] = out[m], out[i]
    return out`,
  call: "print(sort_words(words))",
  tests: ["words", "[]", "['bb', 'a', 'ab']"],
  hint: "Compare (len(w), w) tuples: Python compares the first item, then the second.",
});
T("insertion-sort", "Warm-up", "Insertion sort the scores", {
  fn: "insertion_sort", viz: "array(nums; i, j)", check: "inplace",
  prompt: "Sort the list in place, ascending, with insertion sort.",
  data: "golf_scores: strokes per round.",
  setup: py`golf_scores = [74, 69, 81, 72, 70, 77, 68]`,
  solution: py`
def insertion_sort(nums):
    for i in range(1, len(nums)):
        key = nums[i]
        j = i - 1
        while j >= 0 and nums[j] > key:
            nums[j + 1] = nums[j]
            j -= 1
        nums[j + 1] = key`,
  call: "insertion_sort(golf_scores)\nprint(golf_scores)",
  tests: ["golf_scores", "[]", "[1]", "[2, 1]", "[3, 3, 1]"],
  hint: "Hold nums[i] as key, shift bigger items right, then drop key into the gap.",
});
T("insertion-sort", "Core", "Insert into a sorted list", {
  fn: "insert_sorted", viz: "array(nums; j)",
  prompt: "nums is sorted. Return a new sorted list with x inserted at the right place, shifting like one step of insertion sort (no sort()).",
  data: "heights_cm: sorted heights of a dance troupe; a new dancer joins.",
  setup: py`heights_cm = [152, 158, 161, 167, 170, 176, 183]`,
  solution: py`
def insert_sorted(nums, x):
    out = list(nums) + [x]
    j = len(out) - 2
    while j >= 0 and out[j] > x:
        out[j + 1] = out[j]
        j -= 1
    out[j + 1] = x
    return out`,
  call: "print(insert_sorted(heights_cm, 165))",
  tests: ["heights_cm, 165", "heights_cm, 140", "heights_cm, 190", "[], 3", "[5, 5], 5"],
  hint: "Append x, then walk it left past every larger value.",
});
T("insertion-sort", "Stretch", "Sort the birthdays", {
  fn: "sort_dates", viz: "array(dates; i, j)",
  prompt: "Dates are 'DD/MM/YYYY' strings. Return them sorted from oldest to newest using insertion sort with your own comparison.",
  data: "birthdays: dates of birth in a club register.",
  setup: py`birthdays = ["14/03/1998", "02/11/1995", "30/01/1998", "09/07/2001", "02/11/1994"]`,
  solution: py`
def sort_dates(dates):
    def key(d):
        day, month, year = d.split("/")
        return (int(year), int(month), int(day))
    out = list(dates)
    for i in range(1, len(out)):
        cur = out[i]
        j = i - 1
        while j >= 0 and key(out[j]) > key(cur):
            out[j + 1] = out[j]
            j -= 1
        out[j + 1] = cur
    return out`,
  call: "print(sort_dates(birthdays))",
  tests: ["birthdays", "[]", "['01/01/2000', '31/12/1999']"],
  hint: "Turn 'DD/MM/YYYY' into (year, month, day) before comparing.",
});
T("merge-sort", "Warm-up", "Merge two sorted rotas", {
  fn: "merge", viz: "array(a; i) array(b; j) array(out)",
  prompt: "a and b are sorted. Return one sorted list containing everything from both, taking the smaller front item each time.",
  data: "morning, evening: sorted shift start times (24-hour clock).",
  setup: py`morning = [600, 700, 830, 1100]
evening = [1300, 1530, 1700, 1900, 2100]
mixed_a = [3, 8, 15, 22]
mixed_b = [1, 9, 10, 30, 31]`,
  solution: py`
def merge(a, b):
    out = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    return out + a[i:] + b[j:]`,
  call: "print(merge(mixed_a, mixed_b))",
  tests: ["morning, evening", "mixed_a, mixed_b", "[], [1, 2]", "[1, 2], []", "[1, 1], [1]"],
  hint: "Two indices i and j; when one list runs out, add what's left of the other.",
});
T("merge-sort", "Core", "Merge sort the book prices", {
  fn: "merge_sort", viz: "array(nums)",
  prompt: "Return a new sorted list using merge sort: split in half, sort each half recursively, merge.",
  data: "book_prices: prices from a second-hand bookshop.",
  setup: py`book_prices = [8, 3, 12, 5, 9, 1, 15, 7, 4]`,
  solution: py`
def merge_sort(nums):
    if len(nums) <= 1:
        return list(nums)
    mid = len(nums) // 2
    left = merge_sort(nums[:mid])
    right = merge_sort(nums[mid:])
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i]); i += 1
        else:
            out.append(right[j]); j += 1
    return out + left[i:] + right[j:]`,
  call: "print(merge_sort(book_prices))",
  tests: ["book_prices", "[]", "[1]", "[2, 1]", "[5, 5, 4, 4]"],
  hint: "Base case: a list of 0 or 1 items is already sorted.",
});
T("merge-sort", "Stretch", "Count inversions", {
  fn: "count_inversions", viz: "array(nums)",
  prompt: "An inversion is a pair i < j with nums[i] > nums[j]. Count them in O(n log n) by counting during merge sort's merge step.",
  data: "rankings: how a judge ranked 8 singers (1 = best), in the audience's order.",
  setup: py`rankings = [3, 1, 6, 2, 8, 5, 4, 7]`,
  solution: py`
def count_inversions(nums):
    def sort(a):
        if len(a) <= 1:
            return a, 0
        mid = len(a) // 2
        left, x = sort(a[:mid])
        right, y = sort(a[mid:])
        out, i, j, inv = [], 0, 0, x + y
        while i < len(left) and j < len(right):
            if left[i] <= right[j]:
                out.append(left[i]); i += 1
            else:
                out.append(right[j]); j += 1
                inv += len(left) - i
        return out + left[i:] + right[j:], inv
    return sort(list(nums))[1]`,
  call: "print(count_inversions(rankings))",
  tests: ["rankings", "[]", "[1, 2, 3]", "[3, 2, 1]", "[2, 4, 1, 3, 5]"],
  hint: "When you take from the right half, every item still waiting in the left half is bigger: that's len(left) - i inversions.",
});
T("quick-sort", "Warm-up", "Partition around a pivot", {
  fn: "partition", viz: "array(nums; lo, hi, i, j)", check: "with_arg",
  prompt: "Lomuto partition: use nums[hi] as the pivot, move smaller items to the left of it, put the pivot in place, and return its final index. Modify nums in place.",
  data: "orders: order values in pounds.",
  setup: py`orders = [35, 12, 48, 7, 29, 51, 18, 30]`,
  solution: py`
def partition(nums, lo, hi):
    pivot = nums[hi]
    i = lo
    for j in range(lo, hi):
        if nums[j] < pivot:
            nums[i], nums[j] = nums[j], nums[i]
            i += 1
    nums[i], nums[hi] = nums[hi], nums[i]
    return i`,
  call: "print(partition(orders, 0, len(orders) - 1), orders)",
  tests: ["orders, 0, 7", "orders, 2, 5", "[1], 0, 0", "[3, 1, 2], 0, 2"],
  hint: "i marks the end of the 'smaller than pivot' zone; j scans the range.",
});
T("quick-sort", "Core", "Quick sort", {
  fn: "quick_sort", viz: "array(nums; lo, hi, i, j)",
  prompt: "Return a new sorted list using quick sort (any partition scheme).",
  data: "page_views: views per article this week.",
  setup: py`page_views = [420, 1305, 88, 760, 1305, 15, 990, 340, 610]`,
  solution: py`
def quick_sort(nums):
    if len(nums) <= 1:
        return list(nums)
    pivot = nums[len(nums) // 2]
    less = [x for x in nums if x < pivot]
    same = [x for x in nums if x == pivot]
    more = [x for x in nums if x > pivot]
    return quick_sort(less) + same + quick_sort(more)`,
  call: "print(quick_sort(page_views))",
  tests: ["page_views", "[]", "[2, 2, 2]", "[9, 1]", "[5, 4, 3, 2, 1, 0]"],
  hint: "Split into less / equal / more than a pivot, sort the outer two recursively, join.",
});
T("quick-sort", "Stretch", "Quickselect the k-th smallest", {
  fn: "kth_smallest", viz: "array(nums; lo, hi, i, j)",
  prompt: "Return the k-th smallest value (k = 1 is the minimum) in average O(n) by partitioning and recursing into one side only.",
  data: "house_prices: sale prices in thousands; k = middle gives the median.",
  setup: py`house_prices = [310, 275, 450, 199, 520, 335, 289, 410, 360]`,
  solution: py`
def kth_smallest(nums, k):
    pivot = nums[len(nums) // 2]
    less = [x for x in nums if x < pivot]
    same = [x for x in nums if x == pivot]
    more = [x for x in nums if x > pivot]
    if k <= len(less):
        return kth_smallest(less, k)
    if k <= len(less) + len(same):
        return pivot
    return kth_smallest(more, k - len(less) - len(same))`,
  call: "print(kth_smallest(house_prices, 5))",
  tests: ["house_prices, 5", "house_prices, 1", "house_prices, 9", "[7], 1", "[4, 4, 1], 2"],
  hint: "After partitioning you know how many values are smaller than the pivot, so you know which side the answer is on.",
});

// ---------------- Stacks and queues ----------------
T("stack", "Warm-up", "Check the brackets", {
  fn: "is_balanced", viz: "array(code; i) stack(stack)",
  prompt: "Return True if every (, [ and { in the snippet is closed in the right order. Other characters are ignored.",
  data: "snippets: lines of code to check.",
  setup: py`snippets = ["print(nums[0])", "if (a[1] > b{2}):", "f(g(h(x)))", "x = [1, 2", "}{"]`,
  solution: py`
def is_balanced(code):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in code:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack`,
  call: "print(is_balanced(snippets[1]))",
  tests: ["snippets[0]", "snippets[1]", "snippets[2]", "snippets[3]", "snippets[4]", "''"],
  hint: "Push openers; a closer must match the top of the stack.",
});
T("stack", "Core", "Reverse Polish calculator", {
  fn: "eval_rpn", viz: "stack(stack)",
  prompt: "Evaluate an expression in reverse Polish notation (tokens like '3', '4', '+'). Support + - * and / (integer division toward zero: int(a / b)).",
  data: "expressions: token lists from a calculator app.",
  setup: py`expressions = [["2", "1", "+", "3", "*"], ["4", "13", "5", "/", "+"], ["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]]`,
  solution: py`
def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t in ("+", "-", "*", "/"):
            b = stack.pop()
            a = stack.pop()
            if t == "+": stack.append(a + b)
            elif t == "-": stack.append(a - b)
            elif t == "*": stack.append(a * b)
            else: stack.append(int(a / b))
        else:
            stack.append(int(t))
    return stack[-1]`,
  call: "print(eval_rpn(expressions[0]))",
  tests: ["expressions[0]", "expressions[1]", "expressions[2]", "['7']"],
  hint: "Numbers are pushed; an operator pops two (the second pop is the left operand).",
});
T("stack", "Core", "Undo in a text editor", {
  fn: "apply_edits", viz: "stack(stack)",
  prompt: "Each op is 'type X' (append the text X) or 'undo' (cancel the most recent type that hasn't been undone). Return the final text.",
  data: "session: what a user did in a notes app.",
  setup: py`session = ["type Hello", "type  wrld", "undo", "type  world", "type !!", "undo", "type !"]`,
  solution: py`
def apply_edits(ops):
    stack = []
    for op in ops:
        if op == "undo":
            if stack:
                stack.pop()
        else:
            stack.append(op[5:])
    return "".join(stack)`,
  call: "print(apply_edits(session))",
  tests: ["session", "[]", "['undo']", "['type a', 'type b', 'undo', 'undo', 'type c']"],
  hint: "Keep each typed piece on a stack; undo pops; join at the end. 'type X'[5:] is X.",
});
T("stack", "Stretch", "Next warmer day", {
  fn: "days_until_warmer", viz: "array(temps; i) stack(stack)",
  prompt: "For each day, return how many days you wait for a warmer temperature (0 if never). Use a stack of indices still waiting: O(n).",
  data: "week_temps: daily highs over 10 days.",
  setup: py`week_temps = [73, 74, 75, 71, 69, 72, 76, 73, 70, 78]`,
  solution: py`
def days_until_warmer(temps):
    out = [0] * len(temps)
    stack = []
    for i in range(len(temps)):
        while stack and temps[stack[-1]] < temps[i]:
            j = stack.pop()
            out[j] = i - j
        stack.append(i)
    return out`,
  call: "print(days_until_warmer(week_temps))",
  tests: ["week_temps", "[30, 40, 50]", "[50, 40, 30]", "[]"],
  hint: "Pop every waiting day that today is warmer than; their wait is i - j.",
});
T("queue", "Warm-up", "Printer queue", {
  fn: "print_order", viz: "queue(queue)",
  prompt: "Jobs arrive in order. Each 'print' event prints (removes) the oldest waiting job. Return the list of printed jobs in order. Use collections.deque.",
  data: "events: either a job name to add, or 'print'.",
  setup: py`from collections import deque
events = ["report.pdf", "photo.jpg", "print", "ticket.pdf", "print", "print", "print", "cv.docx"]`,
  solution: py`
def print_order(events):
    queue = deque()
    printed = []
    for e in events:
        if e == "print":
            if queue:
                printed.append(queue.popleft())
        else:
            queue.append(e)
    return printed`,
  call: "print(print_order(events))",
  tests: ["events", "[]", "['print']", "['a', 'b', 'print', 'c', 'print', 'print']"],
  hint: "append() joins the back, popleft() takes the front.",
});
T("queue", "Core", "Hot potato", {
  fn: "hot_potato", viz: "queue(queue)",
  prompt: "Children stand in a circle. The potato is passed k times (move the front child to the back k times), then the child holding it is out. Repeat until one is left. Return the order children leave, then the winner last.",
  data: "kids: names in the circle.",
  setup: py`from collections import deque
kids = ["Ada", "Bo", "Cal", "Di", "Ed", "Flo"]`,
  solution: py`
def hot_potato(names, k):
    queue = deque(names)
    out = []
    while len(queue) > 1:
        for _ in range(k):
            queue.append(queue.popleft())
        out.append(queue.popleft())
    if queue:
        out.append(queue.popleft())
    return out`,
  call: "print(hot_potato(kids, 3))",
  tests: ["kids, 3", "kids, 1", "kids, 0", "['solo'], 5", "[], 2"],
  hint: "Passing once is queue.append(queue.popleft()).",
});
T("queue", "Core", "Requests in the last 3 seconds", {
  fn: "recent_counts", viz: "queue(queue)",
  prompt: "times are request timestamps in ms, increasing. For each request, return how many requests (including it) happened in the window [t - window, t].",
  data: "pings: millisecond timestamps of requests to a server.",
  setup: py`from collections import deque
pings = [1, 100, 3001, 3002, 3500, 6200, 6300, 9000]`,
  solution: py`
def recent_counts(times, window):
    queue = deque()
    out = []
    for t in times:
        queue.append(t)
        while queue[0] < t - window:
            queue.popleft()
        out.append(len(queue))
    return out`,
  call: "print(recent_counts(pings, 3000))",
  tests: ["pings, 3000", "pings, 100", "[], 10", "[5, 5, 5], 0"],
  hint: "Add the new time, then pop old times off the front while they are too old.",
});
T("queue", "Stretch", "Round-robin scheduler", {
  fn: "round_robin", viz: "queue(queue)",
  prompt: "tasks is a list of (name, time_needed). The CPU runs the front task for up to quantum units; unfinished tasks go to the back. Return task names in the order they finish.",
  data: "jobs: processes and their CPU time.",
  setup: py`from collections import deque
jobs = [("browser", 5), ("music", 2), ("editor", 7), ("backup", 3)]`,
  solution: py`
def round_robin(tasks, quantum):
    queue = deque(tasks)
    done = []
    while queue:
        name, left = queue.popleft()
        if left <= quantum:
            done.append(name)
        else:
            queue.append((name, left - quantum))
    return done`,
  call: "print(round_robin(jobs, 2))",
  tests: ["jobs, 2", "jobs, 10", "jobs, 1", "[], 3"],
  hint: "Pop the front; if it needs more than quantum, push it back with less time left.",
});

// ---------------- Hashing ----------------
T("hash-map", "Warm-up", "Word counts", {
  fn: "word_counts", viz: "hash(counts)", check: "dict",
  prompt: "Return a dict mapping each word (lower-cased, split on spaces) to how many times it appears.",
  data: "review: a product review.",
  setup: py`review = "Great phone great battery The camera is great but the case is not"`,
  solution: py`
def word_counts(text):
    counts = {}
    for w in text.lower().split():
        counts[w] = counts.get(w, 0) + 1
    return counts`,
  call: "print(word_counts(review))",
  tests: ["review", "''", "'a A a'"],
  hint: "counts.get(w, 0) gives 0 for a word you haven't seen yet.",
});
T("hash-map", "Core", "First unrepeated letter", {
  fn: "first_unique", viz: "hash(counts)",
  prompt: "Return the index of the first character that appears exactly once, or -1. Two passes: count, then find.",
  data: "tags: short usernames.",
  setup: py`tags = ["leetcode", "loveleetcode", "aabb", "z"]`,
  solution: py`
def first_unique(s):
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    for i in range(len(s)):
        if counts[s[i]] == 1:
            return i
    return -1`,
  call: "print(first_unique(tags[1]))",
  tests: ["tags[0]", "tags[1]", "tags[2]", "tags[3]", "''"],
  hint: "First pass fills a dict of counts; second pass returns the first index with count 1.",
});
T("hash-map", "Core", "Most-ordered dish", {
  fn: "most_common", viz: "hash(counts)",
  prompt: "Return the item ordered most often. On a tie, return the one that appears first in the list. Return None for an empty list.",
  data: "orders: dishes ordered at a café today.",
  setup: py`orders = ["latte", "bagel", "latte", "muffin", "bagel", "tea", "latte", "bagel"]`,
  solution: py`
def most_common(items):
    counts = {}
    for x in items:
        counts[x] = counts.get(x, 0) + 1
    best = None
    for x in items:
        if best is None or counts[x] > counts[best]:
            best = x
    return best`,
  call: "print(most_common(orders))",
  tests: ["orders", "[]", "['a', 'b', 'b', 'a']", "['tea']"],
  hint: "Count everything, then walk the list in order and keep the first item with the highest count.",
});
T("hash-map", "Stretch", "Group the anagrams", {
  fn: "group_anagrams", viz: "hash(groups)", check: "groups",
  prompt: "Return a list of groups, each group holding words that are anagrams of each other (any order).",
  data: "words: letters from a word game.",
  setup: py`words = ["listen", "silent", "enlist", "google", "inlets", "banana", "gogole", "tinsel"]`,
  solution: py`
def group_anagrams(words):
    groups = {}
    for w in words:
        key = "".join(sorted(w))
        groups.setdefault(key, []).append(w)
    return list(groups.values())`,
  call: "print(group_anagrams(words))",
  tests: ["words", "[]", "['a', 'b', 'a']"],
  hint: "Two words are anagrams when their sorted letters are equal; use that as the dict key.",
});
T("two-sum", "Warm-up", "Two sum", {
  fn: "two_sum", viz: "array(nums; i) hash(seen)",
  prompt: "Return indices (i, j), i < j, of the two expenses that add up to target, in one pass with a dict. Exactly one pair works in each test.",
  data: "expenses: amounts on a credit card statement.",
  setup: py`expenses = [23, 7, 41, 15, 8, 30, 12]`,
  solution: py`
def two_sum(nums, target):
    seen = {}
    for i in range(len(nums)):
        need = target - nums[i]
        if need in seen:
            return (seen[need], i)
        seen[nums[i]] = i
    return None`,
  call: "print(two_sum(expenses, 53))",
  tests: ["expenses, 53", "expenses, 30", "expenses, 20", "[1, 2], 3"],
  hint: "File each number under its index; before filing, look up target - number.",
});
T("two-sum", "Core", "Pairs with a gap", {
  fn: "pairs_with_diff", viz: "hash(seen)",
  prompt: "Count the distinct pairs of values (a, b) with b - a == k (k > 0). Each value pair counts once even if repeated.",
  data: "ages: ages of guests at a party.",
  setup: py`ages = [21, 25, 23, 21, 27, 29, 25, 31]`,
  solution: py`
def pairs_with_diff(nums, k):
    seen = set(nums)
    count = 0
    for a in seen:
        if a + k in seen:
            count += 1
    return count`,
  call: "print(pairs_with_diff(ages, 2))",
  tests: ["ages, 2", "ages, 4", "ages, 100", "[], 1", "[1, 1, 2, 2], 1"],
  hint: "Put the values in a set, then for each value a check whether a + k is there too.",
});
T("two-sum", "Stretch", "Days that sum to a target", {
  fn: "count_subarrays", viz: "array(nums; i) hash(prefix)",
  prompt: "Count the runs of consecutive days whose sales add up exactly to k. Values can be negative (refunds). Use prefix sums in a dict: O(n).",
  data: "net_sales: net sales per day (refunds are negative).",
  setup: py`net_sales = [3, 4, 7, 2, -3, 1, 4, 2]`,
  solution: py`
def count_subarrays(nums, k):
    prefix = {0: 1}
    total = 0
    count = 0
    for x in nums:
        total += x
        count += prefix.get(total - k, 0)
        prefix[total] = prefix.get(total, 0) + 1
    return count`,
  call: "print(count_subarrays(net_sales, 7))",
  tests: ["net_sales, 7", "net_sales, 0", "[1, 1, 1], 2", "[], 0"],
  hint: "A run (i..j] sums to k when prefix[j] - prefix[i] == k: count earlier prefixes equal to total - k.",
});
T("set", "Warm-up", "Unique visitors", {
  fn: "unique_visitors", viz: "hash(seen)",
  prompt: "Return how many different user ids appear in the log.",
  data: "log: user ids, one per page view.",
  setup: py`log = ["u7", "u2", "u7", "u9", "u2", "u4", "u7", "u1"]`,
  solution: py`
def unique_visitors(log):
    seen = set()
    for u in log:
        seen.add(u)
    return len(seen)`,
  call: "print(unique_visitors(log))",
  tests: ["log", "[]", "['a', 'a']"],
  hint: "Add every id to a set; a set keeps one copy of each.",
});
T("set", "Core", "Shared interests", {
  fn: "common_items", viz: "hash(seen)",
  prompt: "Return a sorted list of the items that appear in both lists (each once).",
  data: "ana_likes, ben_likes: hobbies two friends listed.",
  setup: py`ana_likes = ["chess", "hiking", "jazz", "cooking", "chess"]
ben_likes = ["football", "jazz", "chess", "gaming"]`,
  solution: py`
def common_items(a, b):
    seen = set(a)
    return sorted(set(x for x in b if x in seen))`,
  call: "print(common_items(ana_likes, ben_likes))",
  tests: ["ana_likes, ben_likes", "[], ben_likes", "[1, 2, 3], [3, 2, 9]"],
  hint: "Put one list in a set, then test membership for the other list's items.",
});
T("set", "Core", "Repeat within k", {
  fn: "repeat_within", viz: "array(nums; i) hash(window)",
  prompt: "Return True if the same card number is swiped twice within k swipes of each other (indices differ by at most k). Keep a set of the last k values.",
  data: "swipes: card numbers swiped at a gym door.",
  setup: py`swipes = [41, 17, 88, 23, 17, 56, 41, 90]`,
  solution: py`
def repeat_within(nums, k):
    window = set()
    for i in range(len(nums)):
        if nums[i] in window:
            return True
        window.add(nums[i])
        if len(window) > k:
            window.remove(nums[i - k])
    return False`,
  call: "print(repeat_within(swipes, 3))",
  tests: ["swipes, 3", "swipes, 2", "swipes, 6", "[], 1", "[1, 1], 1"],
  hint: "After adding nums[i], drop nums[i - k] so the set never holds more than k values.",
});
T("set", "Stretch", "Longest streak of days", {
  fn: "longest_streak", viz: "hash(days)",
  prompt: "Given day numbers (unordered, may repeat) on which someone exercised, return the length of the longest run of consecutive days, in O(n) with a set.",
  data: "workout_days: day-of-year numbers with a workout.",
  setup: py`workout_days = [100, 4, 200, 1, 3, 2, 101, 5, 102, 3]`,
  solution: py`
def longest_streak(nums):
    days = set(nums)
    best = 0
    for d in days:
        if d - 1 not in days:
            length = 1
            while d + length in days:
                length += 1
            best = max(best, length)
    return best`,
  call: "print(longest_streak(workout_days))",
  tests: ["workout_days", "[]", "[7]", "[1, 3, 5]", "[5, 4, 3, 2, 1]"],
  hint: "Only start counting from a day whose previous day is missing: it begins a run.",
});

// ---------------- Linked lists ----------------
const LL = (spec) => ({ prep: "build_list", setup: LIST_HELPERS + "\n\n" + spec.setup, ...spec, setup: LIST_HELPERS + "\n\n" + spec.setup });
T("linked-list", "Warm-up", "Count the carriages", LL({
  fn: "length", viz: "linked(head)",
  prompt: "Return how many nodes are in the linked list by walking from head to None.",
  data: "train: carriage numbers as a linked list (build_list turns a list into nodes).",
  setup: py`train = build_list([7, 3, 9, 4, 1])`,
  solution: py`
def length(head):
    count = 0
    cur = head
    while cur:
        count += 1
        cur = cur.next
    return count`,
  call: "print(length(train))",
  tests: ["[7, 3, 9, 4, 1]", "[]", "[5]"],
  hint: "cur = cur.next until cur is None.",
}));
T("linked-list", "Core", "Add a carriage at the end", LL({
  fn: "append_value", viz: "linked(head)", post: "to_list",
  prompt: "Add a new node with val at the end of the list and return the head. The list may be empty.",
  data: "train: carriage numbers.",
  setup: py`train = build_list([7, 3, 9])`,
  solution: py`
def append_value(head, val):
    node = Node(val)
    if head is None:
        return node
    cur = head
    while cur.next:
        cur = cur.next
    cur.next = node
    return head`,
  call: "print(to_list(append_value(train, 5)))",
  tests: ["[7, 3, 9], 5", "[], 1", "[2], 2"],
  hint: "Walk to the last node (the one whose next is None) and link the new node there.",
}));
T("linked-list", "Core", "Uncouple a carriage", LL({
  fn: "delete_value", viz: "linked(head)", post: "to_list",
  prompt: "Remove the first node holding val (if any) and return the head of the list.",
  data: "train: carriage numbers.",
  setup: py`train = build_list([7, 3, 9, 3, 4])`,
  solution: py`
def delete_value(head, val):
    if head is None:
        return None
    if head.val == val:
        return head.next
    prev = head
    cur = head.next
    while cur:
        if cur.val == val:
            prev.next = cur.next
            break
        prev = cur
        cur = cur.next
    return head`,
  call: "print(to_list(delete_value(train, 3)))",
  tests: ["[7, 3, 9, 3, 4], 3", "[7, 3, 9], 7", "[7, 3, 9], 9", "[7], 8", "[], 1"],
  hint: "Keep prev one step behind cur; to remove cur, set prev.next = cur.next. The head is a special case.",
}));
T("linked-list", "Stretch", "Middle carriage", LL({
  fn: "middle", viz: "linked(head)",
  prompt: "Return the value of the middle node (the second middle for even lengths) in one pass with a slow and a fast pointer. Return None if empty.",
  data: "train: carriage numbers.",
  setup: py`train = build_list([7, 3, 9, 4, 1, 8])`,
  solution: py`
def middle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow.val if slow else None`,
  call: "print(middle(train))",
  tests: ["[7, 3, 9, 4, 1, 8]", "[7, 3, 9, 4, 1]", "[1]", "[]"],
  hint: "fast moves two nodes for each one slow moves; when fast runs out, slow is halfway.",
}));
T("reverse-list", "Warm-up", "Reverse the train", LL({
  fn: "reverse", viz: "linked(head)", post: "to_list",
  prompt: "Reverse the linked list in place and return the new head.",
  data: "route: stops on a bus route as a linked list.",
  setup: py`route = build_list([1, 2, 3, 4, 5])`,
  solution: py`
def reverse(head):
    prev = None
    cur = head
    while cur:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev`,
  call: "print(to_list(reverse(route)))",
  tests: ["[1, 2, 3, 4, 5]", "[]", "[9]", "[1, 2]"],
  hint: "Three pointers: prev, cur, nxt. Flip cur.next to prev, then move all three along.",
}));
T("reverse-list", "Core", "Palindrome list", LL({
  fn: "is_palindrome_list", viz: "linked(head)",
  prompt: "Return True if the values read the same forwards and backwards.",
  data: "colours: bead colour codes on a necklace string.",
  setup: py`colours = build_list([1, 2, 3, 2, 1])`,
  solution: py`
def is_palindrome_list(head):
    vals = []
    cur = head
    while cur:
        vals.append(cur.val)
        cur = cur.next
    return vals == vals[::-1]`,
  call: "print(is_palindrome_list(colours))",
  tests: ["[1, 2, 3, 2, 1]", "[1, 2, 2, 1]", "[1, 2]", "[]", "[4]"],
  hint: "Simplest: copy values into a list and compare it with its reverse. Bonus: reverse the second half in place for O(1) space.",
}));
T("reverse-list", "Stretch", "Remove the n-th from the end", LL({
  fn: "remove_nth_from_end", viz: "linked(head)", post: "to_list",
  prompt: "Remove the n-th node from the end (n = 1 is the last node) in one pass, and return the head.",
  data: "queue_line: people in a queue as a linked list.",
  setup: py`queue_line = build_list([10, 20, 30, 40, 50])`,
  solution: py`
def remove_nth_from_end(head, n):
    dummy = Node(0, head)
    fast = slow = dummy
    for _ in range(n):
        fast = fast.next
    while fast.next:
        fast = fast.next
        slow = slow.next
    slow.next = slow.next.next
    return dummy.next`,
  call: "print(to_list(remove_nth_from_end(queue_line, 2)))",
  tests: ["[10, 20, 30, 40, 50], 2", "[10, 20, 30, 40, 50], 5", "[10, 20, 30, 40, 50], 1", "[1], 1"],
  hint: "Move fast n steps ahead, then move both until fast is at the last node. A dummy node before head handles removing the head.",
}));

// ---------------- Recursion ----------------
T("recursion", "Warm-up", "Power", {
  fn: "power", viz: "",
  prompt: "Return base ** exp for exp >= 0 recursively, without ** or pow(). For full marks halve exp each call (fast power).",
  data: "Compound growth: 2 cells doubling, 3**5 seedlings…",
  setup: py`base, exp = 2, 10`,
  solution: py`
def power(base, exp):
    if exp == 0:
        return 1
    half = power(base, exp // 2)
    if exp % 2 == 0:
        return half * half
    return half * half * base`,
  call: "print(power(base, exp))",
  tests: ["2, 10", "3, 5", "7, 0", "5, 1", "2, 30"],
  hint: "power(b, e) = power(b, e // 2) squared, times b once more when e is odd.",
});
T("recursion", "Core", "Digital root", {
  fn: "sum_digits", viz: "",
  prompt: "Return the sum of the digits of a non-negative integer, recursively (no str()).",
  data: "card_numbers: numbers to checksum.",
  setup: py`card_numbers = [4012, 987654321, 0, 7]`,
  solution: py`
def sum_digits(n):
    if n < 10:
        return n
    return n % 10 + sum_digits(n // 10)`,
  call: "print(sum_digits(card_numbers[1]))",
  tests: ["4012", "987654321", "0", "7"],
  hint: "The last digit is n % 10; the rest is n // 10.",
});
T("recursion", "Core", "Flatten nested folders", {
  fn: "flatten", viz: "array(out)",
  prompt: "A folder is a list that holds file names or more folders. Return all file names in order, flattened into one list.",
  data: "drive: a nested folder structure.",
  setup: py`drive = ["a.txt", ["photos", ["b.jpg", "c.jpg"], "d.png"], [], ["docs", ["e.pdf"]]]`,
  solution: py`
def flatten(nested):
    out = []
    for item in nested:
        if isinstance(item, list):
            out.extend(flatten(item))
        else:
            out.append(item)
    return out`,
  call: "print(flatten(drive))",
  tests: ["drive", "[]", "[[[[]]]]", "[1, [2, [3, [4]]]]"],
  hint: "If an item is a list, flatten it recursively and extend; otherwise append it.",
});
T("recursion", "Stretch", "Every PIN of length n", {
  fn: "binary_strings", viz: "",
  prompt: "Return all strings of 0s and 1s of length n in increasing order ('00', '01', '10', '11' for n = 2), built recursively.",
  data: "A two-button lock with a code of length n.",
  setup: py`n = 3`,
  solution: py`
def binary_strings(n):
    if n == 0:
        return [""]
    shorter = binary_strings(n - 1)
    return ["0" + s for s in shorter] + ["1" + s for s in shorter]`,
  call: "print(binary_strings(n))",
  tests: ["0", "1", "2", "3"],
  hint: "Every answer for n is '0' or '1' put in front of an answer for n - 1.",
});
T("fibonacci", "Warm-up", "Memoised Fibonacci", {
  fn: "fib", viz: "hash(memo)",
  prompt: "Return the n-th Fibonacci number (fib(0) = 0, fib(1) = 1). n goes up to 80, so plain recursion is far too slow: memoise.",
  data: "Rabbit pairs after n months.",
  setup: py`months = 20`,
  solution: py`
memo = {}
def fib(n):
    if n < 2:
        return n
    if n in memo:
        return memo[n]
    memo[n] = fib(n - 1) + fib(n - 2)
    return memo[n]`,
  call: "print(fib(months))",
  tests: ["0", "1", "10", "30", "80"],
  hint: "Check a dict before computing, and store every answer you compute.",
});
T("fibonacci", "Core", "Tribonacci", {
  fn: "trib", viz: "hash(memo)",
  prompt: "trib(0) = 0, trib(1) = 1, trib(2) = 1, and trib(n) = trib(n-1) + trib(n-2) + trib(n-3). Return trib(n) for n up to 60.",
  data: "A pattern that adds the three previous terms.",
  setup: py`n = 10`,
  solution: py`
memo = {}
def trib(n):
    if n == 0:
        return 0
    if n <= 2:
        return 1
    if n not in memo:
        memo[n] = trib(n - 1) + trib(n - 2) + trib(n - 3)
    return memo[n]`,
  call: "print(trib(n))",
  tests: ["0", "2", "4", "25", "60"],
  hint: "Same memo pattern as fib with three recursive calls.",
});
T("fibonacci", "Stretch", "Decode a secret message", {
  fn: "count_decodings", viz: "hash(memo)",
  prompt: "Letters were encoded A=1 … Z=26. Return how many ways the digit string can be decoded. '0' cannot start a code.",
  data: "messages: intercepted digit strings.",
  setup: py`messages = ["12", "226", "06", "11106", "2611055971756562"]`,
  solution: py`
def count_decodings(s):
    memo = {}
    def ways(i):
        if i == len(s):
            return 1
        if s[i] == "0":
            return 0
        if i in memo:
            return memo[i]
        total = ways(i + 1)
        if i + 1 < len(s) and int(s[i:i + 2]) <= 26:
            total += ways(i + 2)
        memo[i] = total
        return total
    return ways(0)`,
  call: "print(count_decodings(messages[1]))",
  tests: ["messages[0]", "messages[1]", "messages[2]", "messages[3]", "messages[4]"],
  hint: "From position i you can take one digit (if not '0') or two digits (if 10–26). Memoise on i.",
});

// ---------------- Trees ----------------
const TR = (spec) => ({ prep: "build_bst", ...spec, setup: TREE_HELPERS + "\n\n" + spec.setup });
T("bst", "Warm-up", "Is the book in stock?", TR({
  fn: "bst_contains", viz: "tree(root)",
  prompt: "Return True if key is in the BST, walking down left or right from the root (no full traversal).",
  data: "catalogue: ISBN endings inserted into a BST (build_bst inserts them in this order).",
  setup: py`catalogue = build_bst([50, 30, 70, 20, 40, 60, 80])`,
  solution: py`
def bst_contains(root, key):
    node = root
    while node:
        if key == node.key:
            return True
        node = node.left if key < node.key else node.right
    return False`,
  call: "print(bst_contains(catalogue, 60))",
  tests: ["[50, 30, 70, 20, 40, 60, 80], 60", "[50, 30, 70, 20, 40, 60, 80], 65", "[], 1", "[5], 5"],
  hint: "Smaller keys live in the left subtree, larger ones in the right.",
}));
T("bst", "Core", "Cheapest and dearest", TR({
  fn: "bst_min_max", viz: "tree(root)",
  prompt: "Return (smallest key, largest key) of a non-empty BST by following left / right links only.",
  data: "prices: prices inserted into a BST.",
  setup: py`prices = build_bst([45, 20, 70, 10, 30, 65, 90, 5])`,
  solution: py`
def bst_min_max(root):
    lo = root
    while lo.left:
        lo = lo.left
    hi = root
    while hi.right:
        hi = hi.right
    return (lo.key, hi.key)`,
  call: "print(bst_min_max(prices))",
  tests: ["[45, 20, 70, 10, 30, 65, 90, 5]", "[1]", "[3, 2, 1]", "[1, 2, 3]"],
  hint: "The minimum is the leftmost node, the maximum the rightmost.",
}));
T("bst", "Core", "Height of the tree", TR({
  fn: "height", viz: "tree(root)",
  prompt: "Return the number of nodes on the longest path from the root down to a leaf (0 for an empty tree).",
  data: "keys inserted in different orders give different heights.",
  setup: py`balanced = build_bst([4, 2, 6, 1, 3, 5, 7])`,
  solution: py`
def height(node):
    if node is None:
        return 0
    return 1 + max(height(node.left), height(node.right))`,
  call: "print(height(balanced))",
  tests: ["[4, 2, 6, 1, 3, 5, 7]", "[1, 2, 3, 4, 5]", "[]", "[9]"],
  hint: "height(node) = 1 + the taller of its two subtrees.",
}));
T("bst", "Stretch", "Count keys in a range", TR({
  fn: "range_count", viz: "tree(root)",
  prompt: "Return how many keys k satisfy lo <= k <= hi. Skip whole subtrees that cannot contain answers.",
  data: "temperatures: readings inserted into a BST.",
  setup: py`readings = build_bst([18, 12, 25, 8, 15, 21, 30, 10, 14])`,
  solution: py`
def range_count(node, lo, hi):
    if node is None:
        return 0
    if node.key < lo:
        return range_count(node.right, lo, hi)
    if node.key > hi:
        return range_count(node.left, lo, hi)
    return 1 + range_count(node.left, lo, hi) + range_count(node.right, lo, hi)`,
  call: "print(range_count(readings, 12, 21))",
  tests: ["[18, 12, 25, 8, 15, 21, 30, 10, 14], 12, 21", "[18, 12, 25, 8, 15, 21, 30, 10, 14], 0, 100", "[18, 12, 25], 19, 20", "[], 1, 2"],
  hint: "If node.key < lo, everything on its left is too small too.",
}));
T("tree-traversal", "Warm-up", "Pre-order walk", TR({
  fn: "preorder", viz: "tree(root) array(out)",
  prompt: "Return the keys in pre-order: node, then left subtree, then right subtree.",
  data: "org: an org chart stored as a BST of employee numbers.",
  setup: py`org = build_bst([8, 4, 12, 2, 6, 10, 14])`,
  solution: py`
def preorder(node):
    if node is None:
        return []
    return [node.key] + preorder(node.left) + preorder(node.right)`,
  call: "print(preorder(org))",
  tests: ["[8, 4, 12, 2, 6, 10, 14]", "[]", "[1, 2, 3]"],
  hint: "Visit the node first, then recurse left, then right.",
}));
T("tree-traversal", "Core", "Level by level", TR({
  fn: "level_order", viz: "tree(root) queue(queue)",
  prompt: "Return a list of levels, each a list of keys from left to right. Use a queue (BFS on a tree).",
  data: "org: employee numbers by management level.",
  setup: py`from collections import deque
org = build_bst([8, 4, 12, 2, 6, 10, 14, 1])`,
  solution: py`
def level_order(root):
    if root is None:
        return []
    out = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.key)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        out.append(level)
    return out`,
  call: "print(level_order(org))",
  tests: ["[8, 4, 12, 2, 6, 10, 14, 1]", "[]", "[1, 2, 3]"],
  hint: "Process the queue one level at a time: the level's size is len(queue) when you start it.",
}));
T("tree-traversal", "Core", "Count the leaves", TR({
  fn: "count_leaves", viz: "tree(root)",
  prompt: "Return how many nodes have no children.",
  data: "family: a family tree stored as a BST.",
  setup: py`family = build_bst([50, 30, 70, 20, 40, 60, 80, 35])`,
  solution: py`
def count_leaves(node):
    if node is None:
        return 0
    if node.left is None and node.right is None:
        return 1
    return count_leaves(node.left) + count_leaves(node.right)`,
  call: "print(count_leaves(family))",
  tests: ["[50, 30, 70, 20, 40, 60, 80, 35]", "[]", "[1]", "[1, 2, 3]"],
  hint: "A leaf returns 1; any other node returns the sum of its children's counts.",
}));
T("tree-traversal", "Stretch", "Root-to-leaf path sum", TR({
  fn: "has_path_sum", viz: "tree(root)",
  prompt: "Return True if some path from the root down to a leaf has keys adding up to target.",
  data: "trail: a hiking map where each node is the climb in metres.",
  setup: py`trail = build_bst([10, 5, 15, 3, 7, 12, 20])`,
  solution: py`
def has_path_sum(node, target):
    if node is None:
        return False
    if node.left is None and node.right is None:
        return node.key == target
    rest = target - node.key
    return has_path_sum(node.left, rest) or has_path_sum(node.right, rest)`,
  call: "print(has_path_sum(trail, 22))",
  tests: ["[10, 5, 15, 3, 7, 12, 20], 22", "[10, 5, 15, 3, 7, 12, 20], 45", "[10, 5, 15, 3, 7, 12, 20], 15", "[], 0"],
  hint: "Subtract the node's key and ask the children for the rest; at a leaf, check the remainder.",
}));

// ---------------- Heaps ----------------
T("heap", "Warm-up", "Top k scores", {
  fn: "top_k", viz: "heap(h)",
  prompt: "Return the k largest scores, highest first. Keep a min-heap of size k with heapq.",
  data: "arcade: high scores from an arcade machine.",
  setup: py`import heapq
arcade = [8200, 15400, 990, 12100, 15400, 7300, 20500, 3300]`,
  solution: py`
def top_k(nums, k):
    h = []
    for x in nums:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)
    return sorted(h, reverse=True)`,
  call: "print(top_k(arcade, 3))",
  tests: ["arcade, 3", "arcade, 1", "arcade, 0", "[5, 1], 5"],
  hint: "Push each score; whenever the heap holds more than k, pop the smallest.",
});
T("heap", "Core", "Merge sorted feeds", {
  fn: "merge_feeds", viz: "heap(h)",
  prompt: "Each feed is a sorted list of timestamps. Return one sorted list of all of them using a heap of (value, feed, index).",
  data: "feeds: post times from three friends' timelines.",
  setup: py`import heapq
feeds = [[1, 4, 9], [2, 3, 10, 12], [5, 6]]`,
  solution: py`
def merge_feeds(feeds):
    h = []
    for f in range(len(feeds)):
        if feeds[f]:
            heapq.heappush(h, (feeds[f][0], f, 0))
    out = []
    while h:
        val, f, i = heapq.heappop(h)
        out.append(val)
        if i + 1 < len(feeds[f]):
            heapq.heappush(h, (feeds[f][i + 1], f, i + 1))
    return out`,
  call: "print(merge_feeds(feeds))",
  tests: ["feeds", "[]", "[[], [1]]", "[[5, 5], [5]]"],
  hint: "Start with each feed's first item; after popping one, push the next item from the same feed.",
});
T("heap", "Core", "Smash the stones", {
  fn: "last_stone", viz: "heap(h)",
  prompt: "Repeatedly smash the two heaviest stones: equal ones both vanish, otherwise the difference survives. Return the last weight, or 0. (heapq is a min-heap: store negatives.)",
  data: "stones: stone weights in kg.",
  setup: py`import heapq
stones = [2, 7, 4, 1, 8, 1]`,
  solution: py`
def last_stone(stones):
    h = [-s for s in stones]
    heapq.heapify(h)
    while len(h) > 1:
        a = -heapq.heappop(h)
        b = -heapq.heappop(h)
        if a != b:
            heapq.heappush(h, -(a - b))
    return -h[0] if h else 0`,
  call: "print(last_stone(stones))",
  tests: ["stones", "[1]", "[3, 3]", "[]", "[10, 4, 2, 10]"],
  hint: "Negate weights so the heaviest becomes the smallest number in the heap.",
});
T("heap", "Stretch", "Trending hashtags", {
  fn: "top_tags", viz: "hash(counts) heap(h)",
  prompt: "Return the k most frequent tags, most frequent first; ties broken alphabetically.",
  data: "posts: hashtags used today.",
  setup: py`import heapq
posts = ["#ai", "#cats", "#ai", "#food", "#cats", "#ai", "#travel", "#food", "#cats", "#news"]`,
  solution: py`
def top_tags(tags, k):
    counts = {}
    for t in tags:
        counts[t] = counts.get(t, 0) + 1
    h = [(-c, t) for t, c in counts.items()]
    heapq.heapify(h)
    return [heapq.heappop(h)[1] for _ in range(min(k, len(h)))]`,
  call: "print(top_tags(posts, 3))",
  tests: ["posts, 3", "posts, 1", "posts, 10", "[], 2"],
  hint: "Count with a dict, then heap (-count, tag) pairs: Python compares tuples item by item.",
});

// ---------------- Graphs ----------------
const CITY = py`city = {
    "Home": ["Cafe", "Park"], "Cafe": ["Home", "Library", "Gym"], "Park": ["Home", "Gym"],
    "Library": ["Cafe", "Office"], "Gym": ["Cafe", "Park", "Office"], "Office": ["Library", "Gym"],
    "Island": [],
}`;
T("bfs", "Warm-up", "Explore the neighbourhood", {
  fn: "bfs_order", viz: "graph(graph) queue(queue) hash(visited)",
  prompt: "Return the places in the order BFS visits them from start, taking neighbours in the order listed.",
  data: "city: which places connect by a direct footpath.",
  setup: "from collections import deque\n" + CITY,
  solution: py`
def bfs_order(graph, start):
    visited = {start}
    queue = deque([start])
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for nb in graph[node]:
            if nb not in visited:
                visited.add(nb)
                queue.append(nb)
    return order`,
  call: "print(bfs_order(city, 'Home'))",
  tests: ["city, 'Home'", "city, 'Office'", "city, 'Island'"],
  hint: "Mark a place visited when you put it in the queue, not when you take it out.",
});
T("bfs", "Core", "Fewest footpaths", {
  fn: "shortest_hops", viz: "graph(graph) queue(queue) hash(dist)",
  prompt: "Return the smallest number of footpaths from start to goal, or -1 if goal can't be reached.",
  data: "city: the same footpath map.",
  setup: "from collections import deque\n" + CITY,
  solution: py`
def shortest_hops(graph, start, goal):
    dist = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        if node == goal:
            return dist[node]
        for nb in graph[node]:
            if nb not in dist:
                dist[nb] = dist[node] + 1
                queue.append(nb)
    return -1`,
  call: "print(shortest_hops(city, 'Home', 'Office'))",
  tests: ["city, 'Home', 'Office'", "city, 'Home', 'Home'", "city, 'Park', 'Library'", "city, 'Home', 'Island'"],
  hint: "BFS reaches every place first by a shortest route: store dist[nb] = dist[node] + 1.",
});
T("bfs", "Core", "Escape the maze", {
  fn: "maze_steps", viz: "grid(grid; r, c) queue(queue)",
  prompt: "grid rows are strings: '.' open, '#' wall. Return the fewest moves (up/down/left/right) from the top-left to the bottom-right, or -1.",
  data: "maze: a small warehouse floor plan.",
  setup: py`from collections import deque
maze = [
    "..#....",
    ".##.##.",
    "...#...",
    "#.....#",
    "..##...",
]
blocked = [".#", "#."]`,
  solution: py`
def maze_steps(grid):
    rows, cols = len(grid), len(grid[0])
    if grid[0][0] == "#" or grid[rows - 1][cols - 1] == "#":
        return -1
    dist = {(0, 0): 0}
    queue = deque([(0, 0)])
    while queue:
        r, c = queue.popleft()
        if (r, c) == (rows - 1, cols - 1):
            return dist[(r, c)]
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "." and (nr, nc) not in dist:
                dist[(nr, nc)] = dist[(r, c)] + 1
                queue.append((nr, nc))
    return -1`,
  call: "print(maze_steps(maze))",
  tests: ["maze", "blocked", "['.']", "['..', '..']"],
  hint: "Treat each open cell as a node; its neighbours are the four cells around it.",
});
T("bfs", "Stretch", "Distance to every place", {
  fn: "distances", viz: "graph(graph) queue(queue) hash(dist)", check: "dict",
  prompt: "Return a dict mapping every reachable place to its number of footpaths from start.",
  data: "city: the footpath map.",
  setup: "from collections import deque\n" + CITY,
  solution: py`
def distances(graph, start):
    dist = {start: 0}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for nb in graph[node]:
            if nb not in dist:
                dist[nb] = dist[node] + 1
                queue.append(nb)
    return dist`,
  call: "print(distances(city, 'Library'))",
  tests: ["city, 'Library'", "city, 'Home'", "city, 'Island'"],
  hint: "Same as shortest hops, but don't stop early; return the whole dist dict.",
});
const COURSES = py`courses = {
    "Intro": ["Data", "Web"], "Data": ["ML", "DB"], "Web": ["DB"],
    "DB": ["Cloud"], "ML": ["Cloud"], "Cloud": [],
}`;
T("dfs", "Warm-up", "Depth-first tour", {
  fn: "dfs_order", viz: "graph(graph) hash(visited)",
  prompt: "Return the order a recursive DFS visits nodes from start, following neighbours in listed order.",
  data: "courses: which course unlocks which (a directed graph).",
  setup: COURSES,
  solution: py`
def dfs_order(graph, start):
    visited = set()
    order = []
    def go(node):
        visited.add(node)
        order.append(node)
        for nb in graph[node]:
            if nb not in visited:
                go(nb)
    go(start)
    return order`,
  call: "print(dfs_order(courses, 'Intro'))",
  tests: ["courses, 'Intro'", "courses, 'Web'", "courses, 'Cloud'"],
  hint: "Visit, record, then recurse into each unvisited neighbour.",
});
T("dfs", "Core", "Count the islands", {
  fn: "count_islands", viz: "grid(grid; r, c)",
  prompt: "grid rows are strings of '1' (land) and '0' (water). Return how many islands (groups of land joined up/down/left/right) there are.",
  data: "map_tiles: a satellite map of an archipelago.",
  setup: py`map_tiles = [
    "11000",
    "11010",
    "00100",
    "00011",
    "10011",
]`,
  solution: py`
def count_islands(grid):
    rows = len(grid)
    cols = len(grid[0]) if rows else 0
    seen = set()
    def sink(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1" or (r, c) in seen:
            return
        seen.add((r, c))
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1" and (r, c) not in seen:
                count += 1
                sink(r, c)
    return count`,
  call: "print(count_islands(map_tiles))",
  tests: ["map_tiles", "['000']", "['111', '111']", "['101', '010', '101']", "[]"],
  hint: "Each time you find unseen land, count an island and DFS to mark all of it as seen.",
});
T("dfs", "Core", "Can I get there?", {
  fn: "has_path", viz: "graph(graph) hash(visited)",
  prompt: "Return True if goal can be reached from start by following the directed edges.",
  data: "courses: course unlocks.",
  setup: COURSES,
  solution: py`
def has_path(graph, start, goal):
    visited = set()
    def go(node):
        if node == goal:
            return True
        visited.add(node)
        for nb in graph[node]:
            if nb not in visited and go(nb):
                return True
        return False
    return go(start)`,
  call: "print(has_path(courses, 'Web', 'ML'))",
  tests: ["courses, 'Web', 'ML'", "courses, 'Intro', 'Cloud'", "courses, 'Cloud', 'Intro'", "courses, 'DB', 'DB'"],
  hint: "DFS from start and return True as soon as you reach goal.",
});
T("dfs", "Stretch", "Circular prerequisites", {
  fn: "has_cycle", viz: "graph(graph) hash(state)",
  prompt: "Return True if the directed graph has a cycle. Colour nodes: unvisited, on the current path, finished. Meeting a node on the current path means a cycle.",
  data: "courses, broken: one valid plan and one where a course depends on itself.",
  setup: COURSES + "\n" + py`broken = {"A": ["B"], "B": ["C"], "C": ["A"], "D": []}`,
  solution: py`
def has_cycle(graph):
    state = {}
    def go(node):
        state[node] = "path"
        for nb in graph[node]:
            if state.get(nb) == "path":
                return True
            if nb not in state and go(nb):
                return True
        state[node] = "done"
        return False
    return any(node not in state and go(node) for node in graph)`,
  call: "print(has_cycle(broken))",
  tests: ["courses", "broken", "{'x': ['x']}", "{}"],
  hint: "Keep a dict of states; set 'path' when you enter a node and 'done' when you leave it.",
});
const ROADS = py`roads = {
    "Depot": {"A": 7, "B": 9, "F": 14}, "A": {"Depot": 7, "B": 10, "C": 15},
    "B": {"Depot": 9, "A": 10, "C": 11, "F": 2}, "C": {"A": 15, "B": 11, "D": 6},
    "D": {"C": 6, "E": 9}, "E": {"D": 9, "F": 9}, "F": {"Depot": 14, "B": 2, "E": 9},
    "Farm": {},
}`;
T("dijkstra", "Warm-up", "Distances from the depot", {
  fn: "shortest_distances", viz: "graph(graph) hash(dist)", check: "dict",
  prompt: "Return a dict of the shortest road distance (km) from start to every reachable place, using Dijkstra with heapq.",
  data: "roads: road lengths in km between delivery stops.",
  setup: "import heapq\n" + ROADS,
  solution: py`
def shortest_distances(graph, start):
    dist = {start: 0}
    pq = [(0, start)]
    while pq:
        d, node = heapq.heappop(pq)
        if d > dist[node]:
            continue
        for nb, w in graph[node].items():
            if d + w < dist.get(nb, float("inf")):
                dist[nb] = d + w
                heapq.heappush(pq, (d + w, nb))
    return dist`,
  call: "print(shortest_distances(roads, 'Depot'))",
  tests: ["roads, 'Depot'", "roads, 'D'", "roads, 'Farm'"],
  hint: "Pop the closest node; skip stale heap entries; relax each edge.",
});
T("dijkstra", "Core", "Cheapest delivery route", {
  fn: "route_cost", viz: "graph(graph) hash(dist)",
  prompt: "Return the shortest distance from a to b, or -1 if b can't be reached. Stop as soon as b is popped.",
  data: "roads: the same road map.",
  setup: "import heapq\n" + ROADS,
  solution: py`
def route_cost(graph, a, b):
    dist = {a: 0}
    pq = [(0, a)]
    while pq:
        d, node = heapq.heappop(pq)
        if node == b:
            return d
        if d > dist[node]:
            continue
        for nb, w in graph[node].items():
            if d + w < dist.get(nb, float("inf")):
                dist[nb] = d + w
                heapq.heappush(pq, (d + w, nb))
    return -1`,
  call: "print(route_cost(roads, 'Depot', 'E'))",
  tests: ["roads, 'Depot', 'E'", "roads, 'A', 'F'", "roads, 'C', 'C'", "roads, 'Depot', 'Farm'"],
  hint: "The first time b comes off the heap, its distance is final.",
});
T("dijkstra", "Stretch", "Network delay", {
  fn: "network_delay", viz: "graph(graph) hash(dist)",
  prompt: "times holds directed links (u, v, ms). A signal leaves node k. Return how long until all n nodes (1..n) have it, or -1 if some never do.",
  data: "links: router links with latency in ms.",
  setup: py`import heapq
links = [(1, 2, 4), (1, 3, 1), (3, 2, 2), (2, 4, 1), (3, 4, 5), (4, 5, 3)]`,
  solution: py`
def network_delay(times, n, k):
    graph = {i: [] for i in range(1, n + 1)}
    for u, v, w in times:
        graph[u].append((v, w))
    dist = {k: 0}
    pq = [(0, k)]
    while pq:
        d, node = heapq.heappop(pq)
        if d > dist[node]:
            continue
        for nb, w in graph[node]:
            if d + w < dist.get(nb, float("inf")):
                dist[nb] = d + w
                heapq.heappush(pq, (d + w, nb))
    return max(dist.values()) if len(dist) == n else -1`,
  call: "print(network_delay(links, 5, 1))",
  tests: ["links, 5, 1", "links, 5, 2", "links, 6, 1", "[], 1, 1"],
  hint: "Build an adjacency list, run Dijkstra from k, and take the largest distance.",
});

// ---------------- Dynamic programming ----------------
T("dp-grid", "Warm-up", "Paths across a city grid", {
  fn: "unique_paths", viz: "grid(dp; r, c)",
  prompt: "A courier moves only right or down on a rows × cols grid of blocks. Return the number of different routes from top-left to bottom-right, filling a DP table.",
  data: "Grid sizes of city districts.",
  setup: py`rows, cols = 3, 6`,
  solution: py`
def unique_paths(rows, cols):
    dp = [[1] * cols for _ in range(rows)]
    for r in range(1, rows):
        for c in range(1, cols):
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
    return dp[rows - 1][cols - 1]`,
  call: "print(unique_paths(rows, cols))",
  tests: ["3, 6", "1, 1", "2, 2", "5, 5", "10, 10"],
  hint: "The first row and column have exactly one route each.",
});
T("dp-grid", "Core", "Cheapest crossing", {
  fn: "min_path_sum", viz: "grid(dp; r, c)",
  prompt: "Each cell is a toll. Moving only right or down from the top-left to the bottom-right, return the smallest total toll (including both end cells).",
  data: "tolls: toll in coins for each block.",
  setup: py`tolls = [
    [1, 3, 1, 2],
    [1, 5, 1, 9],
    [4, 2, 1, 1],
    [7, 1, 8, 1],
]`,
  solution: py`
def min_path_sum(grid):
    rows, cols = len(grid), len(grid[0])
    dp = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if r == 0 and c == 0:
                dp[r][c] = grid[r][c]
            elif r == 0:
                dp[r][c] = dp[r][c - 1] + grid[r][c]
            elif c == 0:
                dp[r][c] = dp[r - 1][c] + grid[r][c]
            else:
                dp[r][c] = min(dp[r - 1][c], dp[r][c - 1]) + grid[r][c]
    return dp[rows - 1][cols - 1]`,
  call: "print(min_path_sum(tolls))",
  tests: ["tolls", "[[5]]", "[[1, 2, 3]]", "[[1], [2], [3]]"],
  hint: "dp[r][c] = toll here + the cheaper of the cell above and the cell to the left.",
});
T("dp-grid", "Core", "Routes around roadworks", {
  fn: "paths_with_blocks", viz: "grid(dp; r, c)",
  prompt: "1 marks a closed block. Return the number of right/down routes from top-left to bottom-right that avoid closed blocks.",
  data: "roadworks: 0 = open, 1 = closed.",
  setup: py`roadworks = [
    [0, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 0, 1],
    [1, 0, 0, 0],
]`,
  solution: py`
def paths_with_blocks(grid):
    rows, cols = len(grid), len(grid[0])
    dp = [[0] * cols for _ in range(rows)]
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 1:
                dp[r][c] = 0
            elif r == 0 and c == 0:
                dp[r][c] = 1
            else:
                dp[r][c] = (dp[r - 1][c] if r > 0 else 0) + (dp[r][c - 1] if c > 0 else 0)
    return dp[rows - 1][cols - 1]`,
  call: "print(paths_with_blocks(roadworks))",
  tests: ["roadworks", "[[0]]", "[[1]]", "[[0, 1], [1, 0]]", "[[0, 0], [0, 0]]"],
  hint: "A closed block holds 0 routes; otherwise add the routes from above and from the left.",
});
T("dp-grid", "Stretch", "Longest common subsequence", {
  fn: "lcs_length", viz: "grid(dp; i, j)",
  prompt: "Return the length of the longest sequence of characters that appears in both strings in the same order (not necessarily together). Fill a (len(a)+1) × (len(b)+1) table.",
  data: "dna: two short DNA strands.",
  setup: py`dna_a = "AGGTAB"
dna_b = "GXTXAYB"`,
  solution: py`
def lcs_length(a, b):
    dp = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[len(a)][len(b)]`,
  call: "print(lcs_length(dna_a, dna_b))",
  tests: ["dna_a, dna_b", "'abc', 'abc'", "'abc', 'def'", "'', 'abc'", "'abcde', 'ace'"],
  hint: "If the last characters match, extend the diagonal; otherwise take the best of dropping one character.",
});
T("stairs", "Warm-up", "Climbing stairs", {
  fn: "climb", viz: "array(ways; i)",
  prompt: "You climb 1 or 2 steps at a time. Return how many different ways there are to climb n steps, using a bottom-up list.",
  data: "Flights of stairs in a building.",
  setup: py`flights = [1, 2, 5, 10, 30]`,
  solution: py`
def climb(n):
    ways = [1] * (n + 1)
    for i in range(2, n + 1):
        ways[i] = ways[i - 1] + ways[i - 2]
    return ways[n]`,
  call: "print(climb(flights[2]))",
  tests: ["1", "2", "5", "10", "30"],
  hint: "ways[i] = ways[i-1] + ways[i-2], with ways[0] = ways[1] = 1.",
});
T("stairs", "Core", "Rob the street (without alarms)", {
  fn: "max_loot", viz: "array(best; i)",
  prompt: "You can't take from two neighbouring houses. Return the most money you can collect.",
  data: "houses: cash in each house along a street.",
  setup: py`houses = [2, 7, 9, 3, 1, 5, 8, 4]`,
  solution: py`
def max_loot(houses):
    take, skip = 0, 0
    for x in houses:
        take, skip = skip + x, max(take, skip)
    return max(take, skip)`,
  call: "print(max_loot(houses))",
  tests: ["houses", "[]", "[5]", "[1, 2, 3, 1]", "[2, 1, 1, 2]"],
  hint: "best[i] = max(best[i-1], best[i-2] + houses[i]).",
});
T("stairs", "Core", "Fewest coins", {
  fn: "min_coins", viz: "array(dp; i)",
  prompt: "Return the fewest coins that add up to amount, or -1 if it can't be made. Coins can be reused.",
  data: "coins: a currency's coin values.",
  setup: py`coins = [1, 5, 10, 25]
odd_coins = [3, 7]`,
  solution: py`
def min_coins(coins, amount):
    INF = amount + 1
    dp = [0] + [INF] * amount
    for i in range(1, amount + 1):
        for c in coins:
            if c <= i and dp[i - c] + 1 < dp[i]:
                dp[i] = dp[i - c] + 1
    return dp[amount] if dp[amount] <= amount else -1`,
  call: "print(min_coins(coins, 63))",
  tests: ["coins, 63", "coins, 0", "odd_coins, 11", "odd_coins, 5", "[2], 3"],
  hint: "dp[i] = 1 + the smallest dp[i - c] over coins c that fit.",
});
T("stairs", "Stretch", "Best stretch of trading days", {
  fn: "max_subarray", viz: "array(nums; i)",
  prompt: "Return the largest sum of any non-empty run of consecutive days (Kadane's algorithm).",
  data: "profit: daily profit and loss in dollars.",
  setup: py`profit = [-2, 1, -3, 4, -1, 2, 1, -5, 4]`,
  solution: py`
def max_subarray(nums):
    best = cur = nums[0]
    for x in nums[1:]:
        cur = max(x, cur + x)
        best = max(best, cur)
    return best`,
  call: "print(max_subarray(profit))",
  tests: ["profit", "[5]", "[-3, -1, -2]", "[1, 2, 3]"],
  hint: "At each day either extend the current run or start a new one at this day.",
});

// Instruments per task, named after the global dataset so it is drawn from the first step.
const VIZ = {
  length: "linked(train)", append_value: "linked(train)", delete_value: "linked(train)", middle: "linked(train)",
  reverse: "linked(route)", is_palindrome_list: "linked(colours)", remove_nth_from_end: "linked(queue_line)",
  bst_contains: "tree(catalogue)", bst_min_max: "tree(prices)", height: "tree(balanced)", range_count: "tree(readings)",
  preorder: "tree(org) array(out)", level_order: "tree(org) queue(queue)", count_leaves: "tree(family)", has_path_sum: "tree(trail)",
  bfs_order: "graph(city) queue(queue) hash(visited)", shortest_hops: "graph(city) queue(queue) hash(dist)", distances: "graph(city) queue(queue) hash(dist)",
  maze_steps: "grid(maze; r, c) queue(queue)", count_islands: "grid(map_tiles; r, c) hash(seen)",
  dfs_order: "graph(courses) hash(visited)", has_path: "graph(courses) hash(visited)", has_cycle: "graph(broken) hash(state)",
  shortest_distances: "graph(roads) hash(dist)", route_cost: "graph(roads) hash(dist)", network_delay: "graph(graph) hash(dist)",
  min_path_sum: "grid(tolls) grid(dp; r, c)", paths_with_blocks: "grid(roadworks) grid(dp; r, c)",
  max_loot: "array(houses)", int_sqrt: "array(areas)", max_subarray: "array(profit)",
  second_largest: "array(quiz_scores)", merge_sort: "array(nums) array(out)", quick_sort: "array(nums) array(less) array(more)",
  kth_smallest: "array(nums) array(less) array(more)", top_tags: "hash(counts) heap(h)",
};
for (const t of tasks) if (t.fn in VIZ) t.viz = VIZ[t.fn];

// Ids, starter code and solution code.
const counts = {};
export const TASKS = tasks.map((t) => {
  counts[t.lesson] = (counts[t.lesson] || 0) + 1;
  const id = `${t.lesson}-task-${counts[t.lesson]}`;
  const sig = t.solution.split("\n").find((line) => line.startsWith(`def ${t.fn}(`));
  if (!sig) throw new Error(`no def ${t.fn} in ${id}`);
  // Draw the dataset before the call: a parameter name in the viz line also falls back to the global passed in.
  const params = sig.slice(sig.indexOf("(") + 1, sig.lastIndexOf(")")).split(",").map((p) => p.trim().split("=")[0]);
  const callArgs = (t.call.match(new RegExp(`${t.fn}\\(([^)]*)\\)`)) || [, ""])[1].split(",").map((a) => a.trim());
  let viz = t.viz || "";
  params.forEach((p, k) => {
    const arg = callArgs[k];
    if (arg && /^[A-Za-z_]\w*$/.test(arg) && arg !== p) viz = viz.replace(new RegExp(`\\((${p})([;)])`, "g"), `($1=${arg}$2`);
  });
  t.viz = viz;
  const head = (viz ? `# viz: ${viz}\n` : "") + t.setup + "\n\n";
  const starter = head + `${sig}\n    # Write your solution here\n    return None\n\n` + t.call + "\n";
  const solution = head + t.solution + "\n\n" + t.call + "\n";
  return { id, ...t, starter, solutionCode: solution };
});
