from typing import List, Optional, Tuple
import random

# Board positions are indexed 0..8
# Board values: 'X', 'O', '' (empty)

WIN_LINES: Tuple[Tuple[int, int, int], ...] = (
    (0, 1, 2),
    (3, 4, 5),
    (6, 7, 8),
    (0, 3, 6),
    (1, 4, 7),
    (2, 5, 8),
    (0, 4, 8),
    (2, 4, 6),
)


def winning_line(board: List[str]) -> Optional[Tuple[int, int, int]]:
    """Return the winning line tuple (a,b,c) if exists, else None."""
    for a, b, c in WIN_LINES:
        if board[a] and board[a] == board[b] == board[c]:
            return (a, b, c)
    return None


def check_winner(board: List[str]) -> Optional[str]:
    """Return 'X' or 'O' if there is a winner, 'Draw' if board full and no winner, else None."""
    for a, b, c in WIN_LINES:
        if board[a] and board[a] == board[b] == board[c]:
            return board[a]
    if all(cell in ("X", "O") for cell in board):
        return "Draw"
    return None


def available_moves(board: List[str]) -> List[int]:
    return [i for i, v in enumerate(board) if v not in ("X", "O")]


def minimax(board: List[str], is_maximizing: bool, ai: str, human: str) -> int:
    winner = check_winner(board)
    if winner == ai:
        return 10
    if winner == human:
        return -10
    if winner == "Draw":
        return 0

    if is_maximizing:
        best_score = -10_000
        for move in available_moves(board):
            board[move] = ai
            score = minimax(board, False, ai, human)
            board[move] = ""
            best_score = max(best_score, score)
        return best_score
    else:
        best_score = 10_000
        for move in available_moves(board):
            board[move] = human
            score = minimax(board, True, ai, human)
            board[move] = ""
            best_score = min(best_score, score)
        return best_score


def alpha_beta(
    board: List[str], is_maximizing: bool, ai: str, human: str, alpha: int, beta: int
) -> int:
    """Alpha-Beta pruning version of minimax. Returns score from perspective of AI.

    Uses same terminal scoring as minimax: +10 for AI win, -10 for human win, 0 draw.
    """
    winner = check_winner(board)
    if winner == ai:
        return 10
    if winner == human:
        return -10
    if winner == "Draw":
        return 0

    if is_maximizing:
        best_score = -10_000
        for move in available_moves(board):
            board[move] = ai
            score = alpha_beta(board, False, ai, human, alpha, beta)
            board[move] = ""
            best_score = max(best_score, score)
            alpha = max(alpha, best_score)
            if beta <= alpha:
                break
        return best_score
    else:
        best_score = 10_000
        for move in available_moves(board):
            board[move] = human
            score = alpha_beta(board, True, ai, human, alpha, beta)
            board[move] = ""
            best_score = min(best_score, score)
            beta = min(beta, best_score)
            if beta <= alpha:
                break
        return best_score


def best_move(board: List[str], ai: str) -> int:
    """Return the best move index for the AI given the current board and AI symbol.

    Args:
        board: list of 9 with 'X','O','' values
        ai: 'X' or 'O'
    """
    human = "O" if ai == "X" else "X"

    # If first move and center is free, pick center for better play
    if board.count("X") == 0 and board.count("O") == 0 and board[4] == "":
        return 4

    best_score = -10_000
    best_idx = -1
    for move in available_moves(board):
        board[move] = ai
        score = minimax(board, False, ai, human)
        board[move] = ""
        if score > best_score:
            best_score = score
            best_idx = move
    return best_idx


def best_move_alpha_beta(board: List[str], ai: str) -> int:
    """Return best move for AI using alpha-beta pruning. If multiple moves share
    the best score, choose randomly among them for variety while staying optimal.
    """
    human = "O" if ai == "X" else "X"
    moves_scores = []
    best_score = -10_000
    for move in available_moves(board):
        board[move] = ai
        score = alpha_beta(board, False, ai, human, alpha=-10_000, beta=10_000)
        board[move] = ""
        if score > best_score:
            best_score = score
            moves_scores = [move]
        elif score == best_score:
            moves_scores.append(move)
    if not moves_scores:
        return -1
    return random.choice(moves_scores)


def next_player(board: List[str]) -> str:
    x = sum(1 for c in board if c == "X")
    o = sum(1 for c in board if c == "O")
    return "X" if x == o else "O"


# --- Difficulty helpers ---

def random_ai_move(board: List[str]) -> Optional[int]:
    moves = available_moves(board)
    return random.choice(moves) if moves else None


def find_winning_move(board: List[str], player: str) -> Optional[int]:
    for a, b, c in WIN_LINES:
        line = [board[a], board[b], board[c]]
        if line.count(player) == 2 and line.count("") == 1:
            if board[a] == "":
                return a
            if board[b] == "":
                return b
            if board[c] == "":
                return c
    return None


def heuristic_move(board: List[str], ai: str, human: str) -> Optional[int]:
    # 1) Win if possible
    move = find_winning_move(board, ai)
    if move is not None:
        return move
    # 2) Block if needed
    move = find_winning_move(board, human)
    if move is not None:
        return move
    # 3) Take center
    if board[4] == "":
        return 4
    # 4) Take a corner
    corners = [i for i in [0, 2, 6, 8] if board[i] == ""]
    if corners:
        return random.choice(corners)
    # 5) Take any side
    sides = [i for i in [1, 3, 5, 7] if board[i] == ""]
    if sides:
        return random.choice(sides)
    return None


def medium_ai_move(board: List[str], ai: str, human: str) -> Optional[int]:
    # Medium: sometimes random, but tries to block immediate win
    # 40% random, 60% block/win
    if random.random() < 0.4:
        return random_ai_move(board)
    # Try to win
    move = find_winning_move(board, ai)
    if move is not None:
        return move
    # Try to block
    move = find_winning_move(board, human)
    if move is not None:
        return move
    # Else random
    return random_ai_move(board)


def hard_ai_move(board: List[str], ai: str, human: str) -> Optional[int]:
    # Hard: use heuristic (win/block/center/corner/side)
    return heuristic_move(board, ai, human)


def impossible_ai_move(board: List[str], ai: str, human: str) -> Optional[int]:
    # Use alpha-beta pruning (optimal) with random tie-break for variety
    return best_move_alpha_beta(board, ai)


def ai_best_move(board: List[str], ai: str, difficulty: str) -> Optional[int]:
    human = "O" if ai == "X" else "X"
    d = (difficulty or "hard").lower()
    if d in ("easy",):
        return random_ai_move(board)
    if d in ("medium", "normal"):  # alias
        return medium_ai_move(board, ai, human)
    if d in ("hard", "khá"):
        return hard_ai_move(board, ai, human)
    if d in ("impossible", "expert", "khó"):
        return impossible_ai_move(board, ai, human)
    # fallback
    return hard_ai_move(board, ai, human)
