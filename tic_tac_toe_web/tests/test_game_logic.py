import pytest
from tic_tac_toe_web.backend.game_logic import check_winner, best_move, next_player, winning_line


def test_empty_board_no_winner():
    b = [""] * 9
    assert check_winner(b) is None
    assert winning_line(b) is None


def test_row_win():
    b = ["X", "X", "X", "", "", "", "", "", ""]
    assert check_winner(b) == "X"
    assert winning_line(b) == (0, 1, 2)


def test_col_win():
    b = ["O", "", "", "O", "", "", "O", "", ""]
    assert check_winner(b) == "O"


def test_diag_win():
    b = ["X", "", "", "", "X", "", "", "", "X"]
    assert check_winner(b) == "X"


def test_draw():
    b = ["X","O","X","X","O","O","O","X","X"]
    assert check_winner(b) == "Draw"


def test_best_move_center_first():
    b = ["", "", "", "", "", "", "", "", ""]
    assert best_move(b, "X") == 4


def test_next_player():
    assert next_player(["", "", "", "", "", "", "", "", ""]) == "X"
    assert next_player(["X", "", "", "", "", "", "", "", ""]) == "O"
