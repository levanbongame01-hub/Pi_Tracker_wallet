# Pi Tracker Web v0.5

Bản giao diện web/PWA được làm mới theo định hướng sử dụng lâu dài.

## Nội dung cập nhật
- Nhận diện Pi Tracker bằng biểu tượng kính lúp số hóa và ví màu tím; không dùng logo chính thức của Pi Network.
- Giao diện tối xanh navy, điểm nhấn vàng, bố cục rõ ràng trên điện thoại và máy tính.
- Thanh tìm kiếm được giữ sticky khi cuộn danh sách.
- Giữ nguyên hai nút điều hướng dưới: **Thêm địa chỉ ví** và **Ví đã lưu**.
- Làm rõ các nút thao tác trên từng dòng ví.
- Cập nhật biểu tượng PWA, tên và màu giao diện.
- Giữ nguyên luồng lưu ví cục bộ, API đồng bộ và Cloudflare Worker hiện có.

## Triển khai
1. Giải nén ZIP.
2. Tải nội dung thư mục `pi_tracker_work` lên đúng nơi đang host giao diện Pi Tracker.
3. Không thay thế hoặc xóa Worker API `pi-wallet-api` và không sửa binding D1 `DB` khi chỉ cập nhật giao diện.
4. Sau khi cập nhật, mở lại trang và làm mới mạnh (hoặc xóa cache trang/PWA nếu giao diện cũ vẫn còn).

API hiện được cấu hình tại `https://pi-wallet-api.levanbona01.workers.dev`.
Blockexplorer được mở tại `https://blockexplorer.minepi.com/mainnet/`.

## Lưu ý trước khi dùng chính thức
- Đây là bản nâng cấp giao diện, không phải xác nhận kiểm thử production toàn bộ API/Cloudflare D1.
- Chức năng đồng bộ vẫn phụ thuộc Worker API và D1 đang triển khai. Cần kiểm tra thực tế thêm ví, tải lại trang, đồng bộ thiết bị thứ hai và đổi mã đồng bộ trước khi đưa dữ liệu quan trọng vào sử dụng.
- Ứng dụng chỉ quản lý tên và địa chỉ công khai; không nhập passphrase, private key hoặc seed phrase.


## Pi Tracker v0.6
- Replaced app icons with the exact logo image supplied and approved by the user.
- Kept the existing API base, wallet storage format, sync flow, and Cloudflare Worker/D1 integration unchanged.
- Compact wallet rows: readable wallet names, shortened addresses, tighter spacing, and accessible action controls.
- Preserved the two bottom navigation buttons and sticky search toolbar.
- Service worker cache bumped to v6 to ensure the updated interface is fetched.


## Pi Tracker v0.7
- Replaced the main per-wallet Copy action with a fresh, read-only browser request to the public Pi Horizon account endpoint. Lookup results are temporary and are not sent to the Pi Tracker Cloudflare Worker or stored in the wallet database.
- Displays Pi and other balance assets returned by Horizon. Horizon does not expose complete app-specific lock/deposit positions or unlock schedules; the UI states this limitation rather than estimating values.
- Uses no-store requests and shows a clear error on failure; previous results are never reused.
- Prevents duplicate addresses in the loaded wallet list after whitespace removal and case-insensitive comparison. Editing a wallet may retain its own address.
- Search is case-insensitive and Vietnamese diacritic-insensitive for wallet names and addresses.
- Service worker v7 uses network-first fetching, immediate activation and cleanup of old Pi Tracker caches. IndexedDB and localStorage are not cleared.
- Direct browser lookup depends on Horizon CORS. If blocked, the app reports the issue and does not proxy through Cloudflare.


## Pi Tracker v0.7 — Claimable Balance
- Adds a second direct browser-to-Horizon request to `/claimable_balances?claimant=<wallet>&limit=200&order=desc` whenever a wallet is queried. The request uses `cache: "no-store"` and is not routed through the Cloudflare Worker or stored in D1.
- Displays public claimable balance records, asset, amount, record ID, and readable time predicates where possible. Relative predicates are shown as relative conditions when Horizon does not provide enough information to calculate an exact unlock time.
- Claimable balances are not presented as the wallet's full staking, deposit, or app-specific locked balance. Claimable lookup errors are isolated and do not hide a successful account-balance response.
- Direct browser access remains subject to Pi Horizon CORS policy and must be tested from the deployed website/browser.
