from typing import List, Optional, Tuple
import random

# Generic NxN board as flat list. Cells contain 'X', 'O', or ''

Direction = Tuple[int, int]

DIRS: List[Direction] = [
    (1, 0),   # horizontal
    (0, 1),   # vertical
    (1, 1),   # diag down-right
    (1, -1),  # diag up-right
]


def idx(x: int, y: int, w: int) -> int:
    return y * w + x


def in_bounds(x: int, y: int, w: int, h: int) -> bool:
    return 0 <= x < w and 0 <= y < h


def collect_line(board: List[str], w: int, h: int, x: int, y: int, dx: int, dy: int) -> List[int]:
    """Return the list of indices of the contiguous same-symbol line passing through (x,y)."""
    sym = board[idx(x, y, w)]
    if sym not in ("X", "O"):
        return []
    cells = [idx(x, y, w)]
    # forward
    cx, cy = x + dx, y + dy
    while in_bounds(cx, cy, w, h) and board[idx(cx, cy, w)] == sym:
        cells.append(idx(cx, cy, w))
        cx += dx
        cy += dy
    # backward
    cx, cy = x - dx, y - dy
    while in_bounds(cx, cy, w, h) and board[idx(cx, cy, w)] == sym:
        cells.insert(0, idx(cx, cy, w))
        cx -= dx
        cy -= dy
    return cells


def has_exact_five(board: List[str], w: int, h: int, x: int, y: int) -> bool:
    """True if there's a sequence of exactly 5 in any direction through (x,y)."""
    sym = board[idx(x, y, w)]
    if sym not in ("X", "O"):
        return False
    for dx, dy in DIRS:
        cells = collect_line(board, w, h, x, y, dx, dy)
        L = len(cells)
        if L < 5:
            continue
        # Sliding window of size 5; check ends are not extendable
        # Map list of indices to coordinates to check neighbors
        for i in range(0, L - 5 + 1):
            segment = cells[i:i+5]
            # previous cell before segment
            px = (segment[0] % w) - dx
            py = (segment[0] // w) - dy
            nx = (segment[-1] % w) + dx
            ny = (segment[-1] // w) + dy
            prev_ok = not (in_bounds(px, py, w, h) and board[idx(px, py, w)] == sym)
            next_ok = not (in_bounds(nx, ny, w, h) and board[idx(nx, ny, w)] == sym)
            if prev_ok and next_ok:
                return True
    return False


def gomoku_winning_line(board: List[str], w: int, h: int) -> Optional[List[int]]:
    """Return indices of an exact 5-in-a-row if present, else None. Returns first found.
    """
    for y in range(h):
        for x in range(w):
            sym = board[idx(x, y, w)]
            if sym not in ("X", "O"):
                continue
            for dx, dy in DIRS:
                cells = collect_line(board, w, h, x, y, dx, dy)
                L = len(cells)
                if L < 5:
                    continue
                for i in range(0, L - 5 + 1):
                    segment = cells[i:i+5]
                    px = (segment[0] % w) - dx
                    py = (segment[0] // w) - dy
                    nx = (segment[-1] % w) + dx
                    ny = (segment[-1] // w) + dy
                    prev_ok = not (in_bounds(px, py, w, h) and board[idx(px, py, w)] == sym)
                    next_ok = not (in_bounds(nx, ny, w, h) and board[idx(nx, ny, w)] == sym)
                    if prev_ok and next_ok:
                        return segment
    return None


def gomoku_check_winner(board: List[str], w: int, h: int) -> Optional[str]:
    # Check any exact 5-in-a-row
    for y in range(h):
        for x in range(w):
            sym = board[idx(x, y, w)]
            if sym in ("X", "O") and has_exact_five(board, w, h, x, y):
                return sym
    # Draw in gomoku is rare on 30x30; but if full board, call draw
    if all(c in ("X", "O") for c in board):
        return "Draw"
    return None


# --- AI ---

def available_moves(board: List[str]) -> List[int]:
    return [i for i, v in enumerate(board) if v not in ("X", "O")]


def neighbors(w: int, h: int, i: int, radius: int = 3) -> List[int]:
    x, y = i % w, i // w
    cells = []
    for dy in range(-radius, radius + 1):
        for dx in range(-radius, radius + 1):
            if dx == 0 and dy == 0:
                continue
            xx, yy = x + dx, y + dy
            if in_bounds(xx, yy, w, h):
                cells.append(idx(xx, yy, w))
    return cells


def candidate_moves(board: List[str], w: int, h: int) -> List[int]:
    occ = [i for i, v in enumerate(board) if v in ("X", "O")]
    if not occ:
        # start center
        c = (h // 2) * w + (w // 2)
        return [c]
    cand = set()
    for i in occ:
        for nb in neighbors(w, h, i, radius=3):
            if board[nb] == "":
                cand.add(nb)
    return list(cand) or available_moves(board)


def try_winning_move(board: List[str], w: int, h: int, player: str) -> Optional[int]:
    # Consider ALL available cells to avoid missing blocks near borders or far ends
    for m in available_moves(board):
        board[m] = player
        # compute coords
        x, y = m % w, m // w
        if has_exact_five(board, w, h, x, y):
            board[m] = ""
            return m
        board[m] = ""
    return None


def run_info(board: List[str], w: int, h: int, x: int, y: int, dx: int, dy: int, player: str) -> tuple[int, int]:
    """Return (run_len, open_ends) if player plays at (x,y) along direction (dx,dy).
    open_ends counts how many ends (0..2) are empty immediately beyond the run.
    """
    # place temporarily
    temp = board[idx(x, y, w)]
    board[idx(x, y, w)] = player

    # forward
    cnt_f = 0
    cx, cy = x + dx, y + dy
    while in_bounds(cx, cy, w, h) and board[idx(cx, cy, w)] == player:
        cnt_f += 1
        cx += dx
        cy += dy
    open_f = 1 if (in_bounds(cx, cy, w, h) and board[idx(cx, cy, w)] == "") else 0

    # backward
    cnt_b = 0
    cx, cy = x - dx, y - dy
    while in_bounds(cx, cy, w, h) and board[idx(cx, cy, w)] == player:
        cnt_b += 1
        cx -= dx
        cy -= dy
    open_b = 1 if (in_bounds(cx, cy, w, h) and board[idx(cx, cy, w)] == "") else 0

    board[idx(x, y, w)] = temp
    run_len = 1 + cnt_f + cnt_b
    open_ends = open_f + open_b
    return run_len, open_ends


def pattern_score(run_len: int, open_ends: int) -> int:
    """Assign scores to common threat patterns (exact-5 game)."""
    # Immediate dangerous/strong patterns
    if run_len >= 5:
        return 1_000_000
    if run_len == 4:
        # open four or closed four
        if open_ends == 2:
            return 120_000
        if open_ends == 1:
            return 60_000
    if run_len == 3:
        if open_ends == 2:
            return 8_000
        if open_ends == 1:
            return 2_000
    if run_len == 2:
        if open_ends == 2:
            return 600
        if open_ends == 1:
            return 200
    if run_len == 1 and open_ends == 2:
        return 30
    return 0


def nearest_distance(board: List[str], w: int, h: int, move: int, max_search: int = 6) -> int:
    """Return Chebyshev distance to nearest occupied cell within max_search; if none, return max_search+1."""
    x0, y0 = move % w, move // w
    for r in range(1, max_search + 1):
        # scan square ring radius r
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if max(abs(dx), abs(dy)) != r:
                    continue
                x, y = x0 + dx, y0 + dy
                if in_bounds(x, y, w, h):
                    v = board[idx(x, y, w)]
                    if v in ("X", "O"):
                        return r
    return max_search + 1


def score_move(board: List[str], w: int, h: int, move: int, ai: str, opp: str, defense_weight: float = 1.1) -> int:
    x, y = move % w, move // w
    total_ai = 0
    total_opp = 0
    # If this move wins immediately (exact 5), super high
    if has_exact_five(board[:move] + [ai] + board[move + 1 :], w, h, x, y):
        return 1_000_000
    # Evaluate along each direction
    for dx, dy in DIRS:
        rl, oe = run_info(board, w, h, x, y, dx, dy, ai)
        total_ai += pattern_score(rl, oe)
        rl2, oe2 = run_info(board, w, h, x, y, dx, dy, opp)
        total_opp += pattern_score(rl2, oe2)
    # Proximity: discourage far random placements
    dist = nearest_distance(board, w, h, move, max_search=8)
    # closer is better: reward diminishing with distance; if empty board, center handled by candidate_moves
    proximity = max(0, 9 - dist) * 250
    # Defense is important: weight opponent threats slightly higher
    return total_ai + int(defense_weight * total_opp) + proximity


def heuristic(board: List[str], w: int, h: int, move: int, ai: str, opp: str, defense_weight: float = 1.1) -> int:
    return score_move(board, w, h, move, ai, opp, defense_weight)


def best_reply_score(board: List[str], w: int, h: int, player: str, opp: str, limit: int = 30, defense_weight: float = 1.1) -> int:
    """Return opponent's best heuristic score after player just moved. Used for 1-ply lookahead.
    We consider opponent's immediate win/block first, else take max heuristic among top candidates.
    """
    # Opp immediate win
    win = try_winning_move(board, w, h, opp)
    if win is not None:
        return 1_000_000
    # Otherwise, evaluate opponent's top candidate moves
    cands = candidate_moves(board, w, h)
    scored = [(m, heuristic(board, w, h, m, opp, player, defense_weight)) for m in cands]
    scored.sort(key=lambda t: t[1], reverse=True)
    if not scored:
        return 0
    return scored[0][1]


def offensive_threat_score(board: List[str], w: int, h: int, move: int, ai: str) -> int:
    """Return max pattern_score along any direction if AI plays at move.
    Used to prioritize creating strong threats (e.g., open-four or closed-four).
    """
    x, y = move % w, move // w
    best = 0
    for dx, dy in DIRS:
        rl, oe = run_info(board, w, h, x, y, dx, dy, ai)
        best = max(best, pattern_score(rl, oe))
    return best


def gomoku_ai_best_move(board: List[str], w: int, h: int, ai: str, difficulty: str) -> Optional[int]:
    opp = "O" if ai == "X" else "X"
    d = (difficulty or "hard").lower()

    cands = candidate_moves(board, w, h)
    if not cands:
        return None

    if d in ("easy",):
        # Upgrade EASY to previous MEDIUM behavior with stability
        win = try_winning_move(board, w, h, ai)
        if win is not None:
            return win
        block = try_winning_move(board, w, h, opp)
        if block is not None:
            return block
        scored = [(m, heuristic(board, w, h, m, ai, opp, 1.1)) for m in cands]
        best = max(scored, key=lambda t: t[1])[1]
        top = [m for m, s in scored if s >= best - 800]
        return random.choice(top)

    # Medium: win > block > random among top few
    if d in ("medium", "normal"):
        win = try_winning_move(board, w, h, ai)
        if win is not None:
            return win
        block = try_winning_move(board, w, h, opp)
        if block is not None:
            return block
        # Use 1-ply lookahead with smaller beam
        pre = [(m, heuristic(board, w, h, m, ai, opp, 1.15)) for m in cands]
        pre.sort(key=lambda t: t[1], reverse=True)
        topk = pre[:30]
        best_val = -10**12
        choice = None
        for m, my_score in topk:
            if board[m] != "":
                continue
            board[m] = ai
            x, y = m % w, m // w
            if has_exact_five(board, w, h, x, y):
                board[m] = ""
                return m
            opp_best = best_reply_score(board, w, h, ai, opp, limit=25, defense_weight=1.15)
            board[m] = ""
            val = my_score - opp_best
            if val > best_val:
                best_val = val
                choice = m
        if choice is not None:
            return choice
        return pre[0][0] if pre else random.choice(cands)

    # Hard: win > block > stronger 1-ply (larger beam, higher defense weight)
    win = try_winning_move(board, w, h, ai)
    if win is not None:
        return win
    block = try_winning_move(board, w, h, opp)
    if block is not None:
        return block

    # Pre-score candidates and take top-K for lookahead
    pre = [(m, heuristic(board, w, h, m, ai, opp, 1.3)) for m in cands]
    pre.sort(key=lambda t: t[1], reverse=True)
    topk = pre[:80]

    best_val = -10**12
    best_choices: List[int] = []
    for m, my_score in topk:
        # simulate our move
        if board[m] != "":
            continue
        board[m] = ai
        # if we just won exactly-5, choose immediately
        x, y = m % w, m // w
        if has_exact_five(board, w, h, x, y):
            board[m] = ""
            return m
        # opponent best reply score
        opp_best = best_reply_score(board, w, h, ai, opp, limit=35, defense_weight=1.3)
        board[m] = ""
        # objective: maximize (my_score - opp_best)
        val = my_score - opp_best
        if val > best_val:
            best_val = val
            best_choices = [m]
        elif val == best_val:
            best_choices.append(m)

    if best_choices:
        return random.choice(best_choices)
    # fallback
    return pre[0][0] if pre else random.choice(cands)
