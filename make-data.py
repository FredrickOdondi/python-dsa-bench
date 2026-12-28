# Makes the data files the analytics lessons and projects read. Same seed, same files: python3 make-data.py
import csv, math, random
from datetime import date, datetime, timedelta
from pathlib import Path
HERE = Path(__file__).parent / "data"
def save(name, head, rows):
    with open(HERE / name, "w", newline="") as f:
        w = csv.writer(f); w.writerow(head); w.writerows(rows)

# ---- small tables for the lessons: every row fits on the rack ----
save("sales.csv", ["day", "item", "qty", "price"], [
    ["Mon", "chai", 12, 30], ["Mon", "samosa", 8, 50], ["Tue", "chai", 15, 30], ["Tue", "mandazi", 20, 10], ["Wed", "chapati", 9, 40],
    ["Wed", "samosa", 14, 50], ["Thu", "chai", 7, 30], ["Thu", "mandazi", 25, 10], ["Fri", "samosa", 18, 50], ["Fri", "chapati", 11, 40]])
save("costs.csv", ["item", "cost"], [["chai", 12], ["samosa", 28], ["mandazi", 4], ["soda", 45]])
save("orders.csv", ["customer", "item", "paid"], [
    ["Amina", "chai", 30], ["Brian", "", 50], ["Chebet", "samosa", ""], ["Dan", "mandazi", 10], ["Esther", "chai", ""], ["Farid", "chapati", 40], ["Grace", "samosa", 50], ["Hassan", "chapati", ""]])
save("messy.csv", ["stall", "item", "price"], [
    [" asha", "Chai", "KSh 30"], ["Asha ", "samosa", "KSh 50"], ["ASHA", "chai", "KSh 30"], ["Ben", "Mandazi", "KSh 10"], ["ben ", "chapati", "KSh 40"], ["Ben", "Mandazi", "KSh 10"], [" Chao", "samosa", "KSh 55"], ["chao", "CHAI", "KSh 25"]])
save("wages.csv", ["name", "pay"], [["Amina", 20], ["Brian", 22], ["Chebet", 24], ["Dan", 25], ["Esther", 26], ["Farid", 28], ["Boss", 135]])
save("visitors.csv", ["date", "visitors"], [[(date(2026, 3, 2) + timedelta(d)).isoformat(), v] for d, v in enumerate([41, 38, 45, 52, 67, 90, 74, 44, 40, 49, 55, 72, 96, 81])])
save("stalls.csv", ["stall", "takings"], [["Asha", 9600], ["Ben", 9200], ["Chao", 9900], ["Dina", 9400]])
random.seed(11)
save("waits.csv", ["patient", "minutes"], [[i + 1, max(2, round(random.gauss(14, 4) if i % 10 < 7 else random.gauss(38, 5)))] for i in range(60)])
random.seed(5)
rents = []
for i in range(18):
    size = random.randrange(18, 90, 3); area = ["Town", "Estate"][i % 2]
    rents.append([size, round((6000 + 420 * size + (7000 if area == "Town" else 0) + random.gauss(0, 2200)) / 500) * 500, area])
save("rents.csv", ["size", "rent", "area"], rents)
random.seed(142)
chai = []
for d in range(30):
    t = round(random.uniform(12, 30), 1); chai.append([(date(2026, 6, 1) + timedelta(d)).isoformat(), t, round(190 - 4.6 * t + random.gauss(0, 8))])
save("chai.csv", ["date", "temp", "cups"], chai)
random.seed(3)
save("heights.csv", ["height"], [[round(random.gauss(165, 9))] for _ in range(400)])

# ---- the projects: real sizes, real mess ----
random.seed(21)
stalls, goods = {"Asha": 1.15, "Ben": 0.8, "Chao": 1.0, "Dina": 1.3}, {"tomato": 60, "onion": 80, "kale": 30, "mango": 45, "avocado": 25}
rows = []
for d in range(28):
    day = date(2026, 5, 4) + timedelta(d)
    for s, k in stalls.items():
        for _ in range(random.choice([1, 1, 2])):
            g = random.choice(list(goods)); q = max(1, round(random.gauss(14 if day.weekday() < 5 else 24, 5) * k * (1.7 if g == "mango" and s == "Ben" else 1)))
            name = random.choice([s, s, s, s.lower(), s.upper(), f" {s}", f"{s} "]); price = goods[g] + random.choice([-5, 0, 0, 5])
            rows.append([day.isoformat(), name, g, q if random.random() > 0.06 else "", f"KSh {price}" if random.random() < 0.35 else price])
for at in (17, 60, 101, 140): rows.insert(at, list(rows[at - 1]))
save("market.csv", ["date", "stall", "item", "kilos", "price"], rows)
random.seed(34)
trips = []
for i in range(240):
    day = date(2026, 4, 6) + timedelta(random.randrange(21)); week = day.weekday() < 5
    hour = random.choices(range(6, 21), [6, 10, 9, 5, 3, 3, 4, 4, 3, 4, 7, 11, 10, 6, 3] if week else [2, 3, 4, 6, 7, 7, 7, 6, 6, 5, 5, 4, 4, 3, 2])[0]
    route = random.choice(["Ngong Rd", "Thika Rd", "Jogoo Rd"]); base = {"Ngong Rd": 26, "Thika Rd": 34, "Jogoo Rd": 22}[route]
    jam = (1.9 if hour in (7, 8, 17, 18) else 1.35 if hour in (6, 9, 16, 19) else 1.0) if week else 1.0
    mins = max(9, round(base * jam + random.gauss(0, 4)))
    trips.append([datetime(day.year, day.month, day.day, hour, random.randrange(0, 60, 5)).strftime("%Y-%m-%d %H:%M"), route, mins, 50 if hour not in (7, 8, 17, 18) else 80])
trips.sort()
save("trips.csv", ["left", "route", "minutes", "fare"], trips)
random.seed(77)
soda = []
for d in range(80):
    day = date(2026, 1, 1) + timedelta(d); t = round(24 + 6 * math.sin(d / 9) + random.gauss(0, 1.8), 1); rain = random.random() < (0.35 if t < 24 else 0.12)
    soda.append([day.isoformat(), t, "yes" if rain else "no", max(4, round(-62 + 5.4 * t - (22 if rain else 0) + random.gauss(0, 7)))])
save("soda.csv", ["date", "temp", "rain", "sold"], soda)
# ---- data science: small sets where each idea can be seen ----
random.seed(8)
signs = []
for d in range(48):
    bright = d % 2 == 0
    signs.append([(date(2026, 7, 1) + timedelta(d)).isoformat(), "bright" if bright else "plain", round(random.gauss(35 if bright else 30, 5)), round(random.gauss(52, 14))])
save("signs.csv", ["date", "sign", "sold", "tips"], signs)
random.seed(19)
mangoes = []
for i in range(40):
    ripe = i % 2 == 0
    soft, smell = (random.gauss(6.6, 1.5), random.gauss(6.4, 1.6)) if ripe else (random.gauss(3.6, 1.5), random.gauss(3.8, 1.6))
    mangoes.append([round(random.uniform(180, 420)), round(min(9.8, max(0.3, soft)), 1), round(min(9.8, max(0.3, smell)), 1), "ripe" if ripe else "not yet"])
save("mangoes.csv", ["weight", "soft", "smell", "state"], mangoes)
random.seed(27)
riders = []
for i in range(80):
    wait, age = round(random.uniform(1, 24)), round(random.uniform(16, 70)); back = wait < 9 or age > 45
    if random.random() < 0.08: back = not back
    riders.append([wait, age, "yes" if back else "no"])
save("riders.csv", ["wait", "age", "back"], riders)
random.seed(44)
clinic = []
for i in range(120):
    sick = i % 8 == 0; clinic.append([i + 1, min(98, max(2, round(random.gauss(66, 13) if sick else random.gauss(36, 13)))), "yes" if sick else "no"])
save("clinic.csv", ["patient", "score", "sick"], clinic)
random.seed(12)
save("deliveries.csv", ["km", "minutes"], [[k, max(3, round(4.2 * k + random.gauss(0, 3)))] for k in [round(random.uniform(1, 9), 1) for _ in range(24)]])
random.seed(6)
shoppers = []
for cx, cy, n in ((5, 4, 18), (20, 5, 16), (9, 15, 14)):
    for _ in range(n): shoppers.append([max(1, round(random.gauss(cx, 2.2))), max(1, round(random.gauss(cy, 1.7)))])
random.shuffle(shoppers)
save("shoppers.csv", ["visits", "items"], shoppers)
# ---- the data science projects ----
random.seed(92)
coffee = []
for i in range(72):
    raised = i % 2 == 0
    # good beans sit on an island: not too dry, not too wet, and heavy enough
    water, weight = (random.gauss(11.2, 1.7) if raised else random.gauss(11.6, 2.1)), random.gauss(152, 20)
    water, weight = round(min(15.5, max(7, water)), 1), round(min(199, max(104, weight)))
    good = ((water - 11.2) / 1.4) ** 2 + ((weight - 156) / 36) ** 2 < 1
    if random.random() < 0.05: good = not good
    coffee.append([f"B{i + 1:02d}", "raised" if raised else "ground", water, weight, "good" if good else "plain"])
save("coffee.csv", ["bag", "dried", "water", "weight", "taste"], coffee)
random.seed(91)
homes = []
for cx, cy, sx, sy, n in ((1.3, 3.1, 0.45, 0.4, 34), (4.7, 3.3, 0.5, 0.4, 26), (3.4, 0.85, 0.6, 0.35, 30)):
    for _ in range(n):
        e, up = min(5.9, max(0.1, random.gauss(cx, sx))), min(4.4, max(0.1, random.gauss(cy, sy)))
        homes.append([round(e, 1), round(up, 1), max(3, round(16 * math.hypot(e - 0.5, up - 0.5) + random.gauss(0, 5)))])
random.shuffle(homes)
save("homes.csv", ["east", "north", "minutes"], homes)
def member():
    visits, months = min(20, max(0, round(random.gauss(8, 4.6)))), max(1, min(36, round(random.expovariate(1 / 13)) + 1))
    left = visits < 6 and months < 14
    if random.random() < 0.11: left = not left
    return [visits, months, "yes" if left else "no"]
random.seed(94)
save("members.csv", ["visits", "months", "left"], [member() for _ in range(240)])
random.seed(24)
save("today.csv", ["name", "visits", "months"], [[n, *member()[:2]] for n in "Achieng Barasa Cherono Daudi Ekiru Fatuma Gitau Halima Imani Juma Kamau Leila Mwangi Naliaka Otieno Pendo Rehema Simiyu Tabitha Wafula".split()])
# ---- the scikit-learn projects: rents that bend near town, crops that share a border, messages that try to trick you ----
def flat():
    size, km = round(random.uniform(18, 120)), round(min(18, max(0.3, random.expovariate(1 / 5.5))), 1)
    return size, km, 7 + 0.3 * size + 30 * math.exp(-km / 2.2)
def flats(seed, seed2):
    random.seed(seed); rows = []
    for _ in range(200):
        s, k, r = flat(); rows.append([s, k, max(6, round(r + random.gauss(0, 2.6), 1))])
    save("flats.csv", ["size", "km", "rent"], rows)
    random.seed(seed2); rows = []
    for n in "Acacia Baraka Cedar Dhow Ebony Furaha Ghala Heshima Iroko Jacaranda Kilele Lulu".split():
        s, k, r = flat(); rows.append([n, s, k, round(r * (random.uniform(1.4, 1.7) if random.random() < 0.3 else random.uniform(0.92, 1.08)))])
    save("adverts.csv", ["flat", "size", "km", "asking"], rows)
CROPS = {"maize": (22, 2.6, 900, 230, 90), "tea": (16.5, 2.0, 1600, 230, 50), "sorghum": (27, 2.2, 520, 170, 50), "rice": (27, 1.9, 1550, 260, 50)}
def fields(seed, seed2):
    random.seed(seed); rows = []
    for crop, (t, st, r, sr, n) in CROPS.items():
        for _ in range(n): rows.append([int(min(2300, max(250, round(random.gauss(r, sr), -1)))), round(min(33, max(11, random.gauss(t, st))), 1), crop])
    random.shuffle(rows); save("fields.csv", ["rain", "temp", "crop"], rows)
    random.seed(seed2); rows = []
    for n in "Akinyi Bakari Chebet Dalila Ekal Farida Gathoni Hamisi Ikal Jeptoo Kioko Lagat".split(): rows.append([n, int(round(random.uniform(400, 2000), -1)), round(random.uniform(14, 30), 1)])
    save("farms.csv", ["farmer", "rain", "temp"], rows)
A, T, W = [200, 500, 1000, 2000, 5000, 20000], ["5pm", "6pm", "7pm", "8pm", "9am"], ["mum", "Achieng", "Juma", "the shop", "my sister", "uncle", "the school"]
TRICK = """You have won {a} shillings! Send your PIN to claim it|Your account is locked. Reply with your PIN now|Your number won a free phone. Call now to claim|Pay a fee of {a} today to get your loan|Free airtime for you! Open the link to claim|Your parcel is held. Pay {a} now to release it|Earn {a} every day from home. Reply YES now|I sent you {a} by mistake. Please send it back|Urgent! Your line will be blocked today. Send your PIN|Lucky winner! Open the link and get {a} free|Your loan is ready. Pay the {a} fee first|Final notice. Confirm your PIN or lose your account|Mum I lost my phone. This is my new number. Send {a} please|You won the lucky draw. Call this number today|Your bank account needs checking. Open this link now|Send {a} now and get back double tomorrow|Free loan with no papers. Reply with your number|Claim your {a} prize before {t} today|Hello I am from the bank. What is your PIN|Your power will be cut at {t}. Pay {a} here now|New job for you. Pay {a} for the uniform first|We could not deliver your parcel. Open the link|You are our lucky winner today. Reply to claim {a}|Is this your photo? Open the link and see|Uncle is in hospital. Send {a} to this number now"""
REAL = """I am home now. Did you eat|Please send {a} for the bus. I will pay you back|The meeting moved to {t} today|Happy birthday! Call me when you are free|The parcel came. Thank you so much|Can you pay the rent today? I will send you my half|{w} says dinner is at {t}|Are you coming on Sunday|I won the race at school today!|Your shoes are ready. Come before {t}|The doctor can see you at {t} tomorrow|Did you find your phone|I left my keys at home. Are you there|We need milk and bread. Also eggs|Thank you for the lift. See you at {t}|The match starts at {t}. Come early|I sent you the photos from Sunday|Reply when you get home please|School is closed tomorrow|The baby is asleep. Do not call|I paid {a} for the shoes. Too much|Come and help me with the homework|My phone was off. Sorry I missed your call|Send me the number for {w} please|The bank closes at {t}. Go now|Did you pay the school fee? It is {a}|I got the job! I start on Monday|{w} is in town today. Come and say hello|Lunch is free at work today. Come|I will be late. The bus broke down|What time is the match today|Your parcel is at my house. Get it any time|Never tell anyone your PIN. Not even me|I owe you {a}. I will bring it at {t}|Rain is coming. Bring the clothes in|{w} is asking for you. Call her back|How is your mother today|The power is back at home|Open the gate please. I am outside|See the photo I sent. Is this your bag|We won! What a match|Good night. Sleep well|Can I borrow {a} until Friday|The clinic is open now. No queue"""
def messages(seed):
    random.seed(seed); seen = set()
    def one(trick):
        while True:
            s = random.choice((TRICK if trick else REAL).split("|")).format(a=random.choice(A), t=random.choice(T), w=random.choice(W)); s = s[0].upper() + s[1:]
            tail = random.choice(["", "", "", "", "Hurry", "Thank you", "Call me", "Do not wait", "Please", "Today only" if trick else "See you soon"]); s = s + ("" if not tail else (" " if s[-1] in "!?" else ". ") + tail)
            if s not in seen: seen.add(s); return s
    rows = [[one(i % 3 == 0), "trick" if i % 3 == 0 else "real"] for i in range(210)]
    random.shuffle(rows); save("messages.csv", ["message", "kind"], rows)
flats(5, 9)
fields(8, 4)
messages(27)
save("inbox.csv", ["message"], [[m] for m in """Achieng says the match starts at 7pm|You won 5000! Open the link to claim it now|Did you eat? I will be late|Your loan is ready. Send your PIN to get 20000|The parcel is at my house|Mum it is me. I have a new number. Send 2000 please|Please open the gate I am home|New job for you. Pay 1000 for the uniform first|Can I borrow 500 until Monday|Your account will be blocked. Reply with your PIN""".split("|")])
# ---- the scikit-learn lessons: goats measured with a tape, banknotes with a clean gap, homes along a river ----
def goats(seed):
    random.seed(seed); rows = []
    for _ in range(60):
        size = random.gauss(0, 1)
        chest, length, height = 72 + 7.5 * size + random.gauss(0, 2), 64 + 6 * size + random.gauss(0, 2.4), 60 + 5 * size + random.gauss(0, 2.4)
        rows.append([round(chest), round(length), round(height), round(max(9, 0.72 * chest + 0.38 * length - 42 + random.gauss(0, 1.6)), 1)])
    save("goats.csv", ["chest", "length", "height", "kg"], rows)
def notes(seed):
    # two clouds with a clear road between them: 0.45 * thread + 0.89 * shine stays under 6.7 for fakes and over 8.6 for real ones
    random.seed(seed); rows, want = [], {"fake": 24, "real": 24}
    while any(want.values()):
        w, s = random.uniform(0.6, 15.4), random.uniform(0.5, 9.5); side = 0.45 * w + 0.89 * s
        kind = "fake" if 2.5 < side < 6.7 else "real" if 8.6 < side < 13.2 else None
        if kind and want[kind]: want[kind] -= 1; rows.append([round(w, 1), round(s, 1), kind])
    random.shuffle(rows); save("notes.csv", ["thread", "shine", "kind"], rows)
def river(seed):
    # homes along a bend in the river, a round village inside the bend, a market town, and a few that stand alone
    random.seed(seed); rows = []
    for i in range(46):
        a = math.pi * (1.06 - 1.12 * i / 45); rows.append([6 + 4.4 * math.cos(a) + random.gauss(0, 0.17), 2.4 + 5.6 * math.sin(a) + random.gauss(0, 0.17)])
    for cx, cy, sd, n in ((6, 3.0, 0.55, 26), (13.4, 6.4, 0.62, 26)):
        for _ in range(n): rows.append([random.gauss(cx, sd), random.gauss(cy, sd)])
    rows += [[1.2, 8.9], [14.6, 1.3], [12.0, 2.6], [15.2, 9.3], [9.6, 9.4]]
    rows = [[round(min(15.8, max(0.2, x)), 1), round(min(9.8, max(0.2, y)), 1)] for x, y in rows]
    random.shuffle(rows); save("river.csv", ["east", "north"], rows)
goats(3)
notes(12)
river(7)
# ---- the projects after the scikit-learn lessons: loans, bread, crashes and beans ----
def loans(seed):
    # taking a lot compared with what you earn, and having paid late before, is what goes wrong
    random.seed(seed)
    def person():
        income = max(4, round(random.gauss(17, 6))); amount = max(5, min(60, round(random.gauss(26, 12)))); late = random.choices([0, 1, 2, 3, 4], [46, 24, 15, 10, 5])[0]
        return income, amount, late, 1 / (1 + math.exp(-(-1.75 + 0.092 * (amount - 26) - 0.2 * (income - 17) + 0.78 * (late - 0.6))))
    rows = []
    for _ in range(260):
        i, a, l, p = person(); rows.append([i, a, l, "no" if random.random() < p else "yes"])
    save("loans.csv", ["income", "amount", "late", "back"], rows)
    save("asking.csv", ["name", "income", "amount", "late"], [["Amina", 24, 20, 0], ["Brian", 9, 40, 1], ["Chebet", 17, 15, 1], ["Dan", 30, 55, 0], ["Esther", 12, 12, 0], ["Farid", 20, 30, 3], ["Grace", 15, 38, 0], ["Hassan", 26, 25, 2], ["Imani", 8, 10, 0], ["Juma", 22, 45, 2]])
def bread(seed):
    # Saturdays are big unless it pours, Sundays are quiet, payday brings people in
    random.seed(seed); rows, first = [], date(2026, 1, 5)
    for d in range(300):
        day = first + timedelta(d); w = day.weekday(); rain = 0 if random.random() < 0.55 else round(random.expovariate(1 / 9))
        want = 118 + [-6, 0, 2, 4, 22, 64, -34][w] + (30 if day.day >= 27 or day.day <= 2 else 0) - (rain > 4) * 20 - (rain > 12) * 14 - (w == 5 and rain > 4) * 30
        rows.append([day.isoformat(), min(rain, 45), max(20, round(want + random.gauss(0, 7)))])
    save("bread.csv", ["date", "rain", "wanted"], rows)
    save("week.csv", ["date", "rain"], [[(date(2026, 11, 2) + timedelta(i)).isoformat(), r] for i, r in enumerate([0, 16, 0, 2, 0, 9, 0])])
def crashes(seed):
    # a long bend (at night), a school crossing (in the morning), a market road (in the evening), a junction (any time), and bad luck anywhere
    random.seed(seed); rows = []; hurt = lambda m: max(0, min(9, round(random.gauss(m, 1.1))))
    hour = lambda h, sd: int(random.gauss(h, sd)) % 24
    for i in range(44):
        a = math.pi * (0.98 - 0.62 * i / 43); rows.append([9.2 + 4.6 * math.cos(a) + random.gauss(0, 0.13), 3.4 + 4.6 * math.sin(a) + random.gauss(0, 0.13), hour(22.6, 1.5), hurt(2.6)])
    for _ in range(26): rows.append([random.gauss(2.3, 0.26), random.gauss(2.0, 0.26), hour(7.6, 0.7), hurt(1.2)])
    for i in range(30): rows.append([6.2 + 4.2 * i / 29 + random.gauss(0, 0.12), 1.5 + 0.9 * i / 29 + random.gauss(0, 0.13), hour(18.4, 1.0), hurt(0.9)])
    for _ in range(24): rows.append([random.gauss(13.6, 0.27), random.gauss(4.6, 0.27), hour(13, 5), hurt(1.4)])
    while len(rows) < 150:
        x, y = random.uniform(0.3, 15.7), random.uniform(0.3, 9.7)
        if min(math.hypot(x - r[0], y - r[1]) for r in rows) > 0.95: rows.append([x, y, random.randrange(24), hurt(1.0)])
    random.shuffle(rows); save("crashes.csv", ["east", "north", "hour", "hurt"], [[round(x, 1), round(y, 1), h, u] for x, y, h, u in rows])
def beans(seed):
    random.seed(seed)
    KIND = {"kidney": (16.4, 7.9, 6.1, 64), "pinto": (14.2, 8.8, 6.5, 42), "butter": (19.5, 11.6, 6.9, 18)}
    def one(k):
        L, W, T, D = KIND[k]; big = random.gauss(1, 0.08); l, w, t = L * big + random.gauss(0, 0.8), W * big + random.gauss(0, 0.5), T * big + random.gauss(0, 0.4)
        return [round(l, 1), round(w, 1), round(t, 1), round(0.66 * l * w * t + random.gauss(0, 45)), max(5, min(99, round(random.gauss(D, 11))))]
    rows = [one(k) + [k] for k in KIND for _ in range(70)]
    random.shuffle(rows); save("beans.csv", ["length", "width", "thick", "weight", "dark", "kind"], rows)
    sack = [one(k) for k, n in (("kidney", 31), ("pinto", 7), ("butter", 2)) for _ in range(n)]; random.shuffle(sack); save("sack.csv", ["length", "width", "thick", "weight", "dark"], sack)
loans(4)
bread(6)
crashes(5)
beans(48)
print("made", len(list(HERE.glob("*.csv"))), "files")
