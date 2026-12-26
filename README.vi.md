# antigravity-kit

*Tác giả: [Hoài Hưng](https://github.com/hoaihung)*

**Tiếng Việt** | **[English](README.md)**

**Active Governance cho Google Antigravity** — bộ khởi tạo gọn nhẹ, thực chiến gồm Global Rule (`GEMINI.md`), **4 lifecycle hooks Node.js chạy thật**, quy trình **test sâu 4 tầng**, và **điều phối model tối ưu quota Google AI Pro**.

> Đưa việc quản trị AI Agent từ *"luật trên giấy dễ bị quên"* sang **chốt chặn cơ học tự động**, đồng thời giữ chi phí token mỗi lượt ở mức tối thiểu.

---

## Thành phần đi kèm

| Tầng | File | Vai trò thực tế |
| :--- | :--- | :--- |
| **Rule chính** | `rules/GEMINI.md` *(EN, khuyên dùng)* / `rules/GEMINI.vi.md` *(VI)* | 75 dòng cô đọng: Bảo mật Zero-Trust, Adversarial Discovery, Evidence-Before-Claim, Vertical Slice / No-Dead-UI, giới hạn kích thước tệp 2 tầng, Kiểm định Độc lập 2 Vai (`>= 8` file logic hoặc vùng nhạy cảm). |
| **SessionStart Hook** | `hooks/session-bootstrap.mjs` | Tự động nạp nhánh Git, số thay đổi chưa commit và trạng thái `CODE_MAP / DECISIONS / LESSONS / STATE.md` ngay đầu phiên. |
| **PreInvocation Hook** | `hooks/context-rot-guard.mjs` | Nhắc 5 bất biến cốt lõi mỗi 40 bước (từ step 50, chống spam bằng state file) để chống *context rot*. |
| **PreToolUse Hook** | `hooks/safety-guard.mjs` | Tách từng phân đoạn lệnh nối (`;`, `&&`, `||`, `|`), xử lý đúng đường dẫn Windows `"C:\"`. Chặn cứng `git push --force`/`+refspec`, `git reset --hard`, `git clean -fd`, `DROP DATABASE/SCHEMA/TABLE`, `TRUNCATE TABLE`, `artisan migrate:fresh/refresh/reset/db:wipe` (thiếu `--env=testing`), xóa đệ quy gốc ổ đĩa (`rm -rf /`, `Remove-Item -Recurse C:\`, `del /s C:\`). Ép hỏi xác nhận trước `git commit`, `git push` (kể cả `--force-with-lease`), `git restore .`. |
| **Stop Hook** | `hooks/proof-before-done.mjs` | Quét `git diff`, `--cached` **và file mới untracked** tìm conflict marker, secret rò rỉ, `TODO/FIXME`, handler rỗng (`onClick={() => {}}`, `@click=""`, `<a href="#">` chết). Tự bỏ qua lượt chỉ đọc / `/plan` và khi `fullyIdle === false`. |

### 4 Skills đi kèm (`skills/`)
- **`deep-testing`** — Kiểm thử sâu đệ quy 4 tầng (`T1` cục bộ, `T2` trọng yếu, `T3` toàn diện A–Z).
- **`ux-architecture-gate`** — Mẫu Bộ 3 `CODE_MAP / DECISIONS / LESSONS` (+ `STATE.md`), UX-First Gate, profile Laravel/React và mẫu `.agents/hooks.json`.
- **`model-routing-advisor`** — Ma trận chọn model Gemini (`Carbon`, `Neon`, `Helium`, `Hydrogen`, `Orchestrator`) tối ưu gói AI Pro.
- **`skill-hub`** — Tổng đài menu nhanh (`01`..`06`, `00`) và 3 flow phối hợp mẫu.

---

## Cài đặt nhanh (1 lệnh, tự backup file cũ)

### Windows (PowerShell)
```powershell
git clone https://github.com/hoaihung/antigravity-kit.git
cd antigravity-kit

# Mặc định: Rule tiếng Anh (tiết kiệm ~30–40% token/lượt — bạn vẫn chat & làm app tiếng Việt bình thường)
.\install.ps1

# Tùy chọn: Rule tiếng Việt
.\install.ps1 -Lang vi
```

### macOS / Linux (Bash)
```bash
git clone https://github.com/hoaihung/antigravity-kit.git
cd antigravity-kit

./install.sh            # Tiếng Anh (mặc định)
./install.sh --lang vi  # Tiếng Việt
```

---

## Chạy bộ test tự động (24 cases, 0 dependency)

```bash
node tests/hooks.test.mjs
```

---

## Hệ sinh thái bên thứ 3 khuyên dùng (Không đóng gói kèm)

Để tôn trọng bản quyền, repo chỉ chứa 100% file tự viết. Khuyến nghị kết hợp cùng:
- [obra/superpowers](https://github.com/obra/superpowers)
- [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill)
- [greensock/gsap-skills](https://github.com/greensock/gsap-skills)
- [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)
- [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills)

---

## Tác giả

Phát triển và duy trì bởi **Hoài Hưng** — [@hoaihung](https://github.com/hoaihung)

---

## Giấy phép

[MIT](LICENSE)
