import os
from flask import Flask, jsonify, render_template, request, redirect, url_for, send_from_directory
from typing import List
from .game_logic import check_winner, winning_line, ai_best_move, next_player
from .gomoku_logic import (
    gomoku_check_winner,
    gomoku_winning_line,
    gomoku_ai_best_move,
)

# Serve non-static assets from project Music directory
BASE_DIR = os.path.dirname(__file__)
MEDIA_DIR = os.path.normpath(os.path.join(BASE_DIR, "..", "Music"))

app = Flask(
    __name__,
    template_folder="../frontend/templates",
    static_folder="../frontend/static",
)

@app.route("/media/<path:filename>")
def media(filename: str):
    return send_from_directory(MEDIA_DIR, filename)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/tic")
def tic():
    return render_template("tic.html")


@app.route("/caro")
def caro():
    return render_template("caro.html")


@app.route("/intro")
def intro():
    return render_template("intro.html")


@app.route("/menu")
def menu():
    # Old index: game mode selection
    return render_template("index.html")


@app.post("/api/ai-move")
def api_ai_move():
    data = request.get_json(force=True) or {}
    board: List[str] = data.get("board", [])
    ai: str = data.get("ai", "O")
    difficulty: str = data.get("difficulty", "hard")

    if not isinstance(board, list) or len(board) != 9:
        return jsonify({"error": "Invalid board"}), 400
    board = [c if c in ("X", "O") else "" for c in board]
    if ai not in ("X", "O"):
        return jsonify({"error": "Invalid ai symbol"}), 400

    # Validate turn correctness (optional, allow client-side freedom)
    # Ensure it's AI's turn
    current = next_player(board)
    if current != ai:
        # Not strictly an error; we can still suggest best move
        pass

    move = ai_best_move(board.copy(), ai, difficulty)
    if move is None or move < 0:
        return jsonify({"move": -1, "winner": check_winner(board), "line": winning_line(board)}), 200

    board_after = board.copy()
    board_after[move] = ai
    winner = check_winner(board_after)
    line = winning_line(board_after)

    return jsonify({"move": move, "winner": winner, "line": line}), 200


@app.post("/api/check")
def api_check():
    data = request.get_json(force=True) or {}
    board: List[str] = data.get("board", [])
    if not isinstance(board, list) or len(board) != 9:
        return jsonify({"error": "Invalid board"}), 400
    board = [c if c in ("X", "O") else "" for c in board]

    winner = check_winner(board)
    line = winning_line(board)
    return jsonify({"winner": winner, "line": line}), 200


# --- Caro (Gomoku) APIs ---
@app.post("/api/caro/check")
def api_caro_check():
    data = request.get_json(force=True) or {}
    board: List[str] = data.get("board", [])
    # Support rectangular: prefer width/height; fallback to size x size
    width = data.get("width")
    height = data.get("height")
    if width is None or height is None:
        size: int = int(data.get("size", 30))
        width = size
        height = size
    else:
        width = int(width)
        height = int(height)

    if not isinstance(board, list) or len(board) != width * height:
        return jsonify({"error": "Invalid board"}), 400
    board = [c if c in ("X", "O") else "" for c in board]

    winner = gomoku_check_winner(board, width, height)
    line = gomoku_winning_line(board, width, height)
    return jsonify({"winner": winner, "line": line}), 200


@app.post("/api/caro/ai-move")
def api_caro_ai_move():
    data = request.get_json(force=True) or {}
    board: List[str] = data.get("board", [])
    width = data.get("width")
    height = data.get("height")
    if width is None or height is None:
        size: int = int(data.get("size", 30))
        width = size
        height = size
    else:
        width = int(width)
        height = int(height)
    ai: str = data.get("ai", "O")
    difficulty: str = data.get("difficulty", "hard")

    if not isinstance(board, list) or len(board) != width * height:
        return jsonify({"error": "Invalid board"}), 400
    board = [c if c in ("X", "O") else "" for c in board]
    if ai not in ("X", "O"):
        return jsonify({"error": "Invalid ai symbol"}), 400

    move = gomoku_ai_best_move(board.copy(), width, height, ai, difficulty)
    if move is None or move < 0:
        return jsonify({"move": -1, "winner": gomoku_check_winner(board, width, height), "line": gomoku_winning_line(board, width, height)}), 200

    board_after = board.copy()
    board_after[move] = ai
    winner = gomoku_check_winner(board_after, width, height)
    line = gomoku_winning_line(board_after, width, height)
    return jsonify({"move": move, "winner": winner, "line": line}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
