
## Giới thiệu tổng quan (VN)
Ứng dụng gồm 2 trò: `Tic-Tac-Toe (3x3)` và `Cờ Caro (Gomoku)`. Backend dùng Flask; Frontend thuần HTML/CSS/JS, có nền gradient động, hiệu ứng chuột, âm thanh nền và SFX. Điều hướng kiểu SPA giúp nhạc phát liền mạch khi chuyển trang.

## Cây thư mục chi tiết
```
tic_tac_toe_web/
  backend/
    app.py               # Khởi động Flask, route trang, API Tic & Caro, route /media
    game_logic.py        # Logic Tic-Tac-Toe + AI, kiểm tra thắng, Minimax, v.v.
    gomoku_logic.py      # Logic Cờ caro (Gomoku): kiểm tra thắng 5, AI heuristic
    __init__.py

  frontend/
    static/
      css/
        style.css        # Toàn bộ giao diện: layout, board, modal, con trỏ, hiệu ứng
      js/
        bg.js            # Nền gradient pastel động
        sound.js         # Nhạc nền loop + hiệu ứng click/move, nút bật/tắt BGM/SFX
        spa.js           # SPA: chặn click link nội bộ, fetch và thay nội dung main
        main.js          # JS cho Tic-Tac-Toe (3x3)
        caro.js          # JS cho Cờ caro (30x15 hiện tại): render, chơi, AI
        intro.js         # Hiệu ứng dành cho trang giới thiệu (nếu dùng)
      img/               # Ảnh tùy chọn
    templates/
      base.html          # Template gốc: chèn css, bg, sound, spa và thẻ audio
      index.html         # Trang menu chọn game
      tic.html           # Giao diện Tic-Tac-Toe
      caro.html          # Giao diện Cờ caro (Gomoku)
      intro.html         # Trang giới thiệu (tùy chọn)
      result.html        # (cũ) ví dụ template kết quả

  Music/                 # Nhạc và âm thanh (do bạn cung cấp)
    loop.mp3             # Nhạc nền (looping)
    mclick.mp3           # Tiếng click khi bấm nút/option
    bubble.mp3           # Tiếng “đặt quân” cho Tic/Caro

  tests/
    test_game_logic.py   # Unit test cho Tic-Tac-Toe
  requirements.txt
```

## Chức năng chính của từng file
- **`backend/app.py`**
  - Route trang: `/`, `/tic`, `/caro`, (tùy chọn `/intro`, `/menu`).
  - API Tic: `POST /api/check`, `POST /api/ai-move`.
  - API Caro: `POST /api/caro/check`, `POST /api/caro/ai-move`.
  - Route tệp âm thanh: `GET /media/<filename>` để phục vụ mp3 trong thư mục `Music/`.

- **`backend/game_logic.py`**
  - Tic-Tac-Toe: biểu diễn bàn cờ, hàm kiểm tra thắng, sinh nước hợp lệ, Minimax cho độ khó cao.

- **`backend/gomoku_logic.py`**
  - Cờ caro: kiểm tra thắng 5 liên tiếp, tính điểm heuristics theo chuỗi, AI ưu tiên chặn/đe dọa.

- **`frontend/templates/base.html`**
  - Khung HTML chung. Nhúng `style.css`, `bg.js`, `sound.js`, `spa.js` và 3 `<audio>` (`#bgm`, `#clickSfx`, `#moveSfx`).
  - Hai nút góc dưới: bật/tắt toàn bộ âm (🔈/🔇) và bật/tắt riêng SFX (🎵/🎶).

- **`frontend/static/js/sound.js`**
  - BGM tự phát sau tương tác đầu tiên; giữ nhạc liền mạch giữa các trang (SPA + resume anchor).
  - Phát SFX click cho nút/link/option; hàm `window.playMove()` phát âm khi đặt quân.
  - Ghi nhớ trạng thái bật/tắt trong `localStorage`.

- **`frontend/static/js/spa.js`**
  - Điều hướng không reload: chặn click link nội bộ, fetch HTML, thay nội dung `main.container`.
  - Giữ script chung, tái nạp script trang (cache-bust) để gắn lại event handler.

- **`frontend/static/js/main.js`** (Tic-Tac-Toe)
  - Render 3x3, điều khiển PvP/PvE, gọi API AI, highlight đường thắng và nước đi cuối (`last-x/last-o`).

- **`frontend/static/js/caro.js`** (Caro)
  - Render lưới lớn theo `COLS x ROWS`, PvP/PvE, gọi API AI 1 nước/lần, modal kết quả.
  - Tự render sau nước AI để ô không bị “mất”. Có thể bật highlight nước cuối tương tự Tic (dễ thêm).

- **`frontend/static/css/style.css`**
  - Màu pastel cố định, nền gradient, modal hiện đại, con trỏ tuỳ biến, hiệu ứng hover.
  - Vẽ X/O bằng CSS (Tic & Caro), dày nét, drop-shadow; class `last-x/last-o` để nhấn nước cuối.

## Cách chạy code
1. Tạo venv và cài đặt phụ thuộc:
   ```powershell
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r tic_tac_toe_web/requirements.txt
   ```
2. Đặt file âm thanh vào `tic_tac_toe_web/Music/` (đúng tên):
   - `loop.mp3`, `mclick.mp3`, `bubble.mp3`
3. Chạy server:
   ```powershell
   python -m tic_tac_toe_web.backend.app
   ```
4. Mở trình duyệt: http://127.0.0.1:5000/

## Mẹo cấu hình/khắc phục
- **Port bận**: đổi port bằng `set FLASK_RUN_PORT=5050` rồi chạy như trên.
- **Autoplay bị chặn**: click 1 lần vào trang để cấp quyền âm thanh. SPA sẽ giữ nhạc liền mạch.
- **Không thấy âm**: kiểm tra Network tab có `/media/loop.mp3` status 200; đúng tên file trong `Music/`.
- **Caro mất X/O**: đã cố định bằng render ngay sau nước đi AI và vẽ X/O theo tỉ lệ `--cell`.
