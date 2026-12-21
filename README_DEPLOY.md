# Bản đồ Thủy lợi

## Mục tiêu
- Giữ nguyên giao diện và logic Bản đồ Thủy lợi hiện có.
- GIS chạy độc lập từ `gis/master.geojson`, không phụ thuộc Render/Technical API.
- Không dùng Cache API cho GIS để tránh giữ bản GeoJSON cũ khi debug/deploy.
- Sửa lỗi `MultiPoint`.
- Hiển thị đầy đủ Placemark từ `master.kmz`, gồm Point, LineString, Polygon và MultiGeometry.

## Dữ liệu GIS
Nguồn dùng để build là `gis_master/master.kmz`. Mỗi Placemark có hình học hợp lệ sinh một GeoJSON Feature, kể cả Polygon và MultiGeometry. Placemark dạng đường rỗng vẫn giữ trong KMZ và được ghi nhận trong log build.

## Cloudflare Workers Static Assets
`wrangler.jsonc` đặt thư mục assets là `.`.

Không tạo thư mục `public/`. Khi deploy phải có ít nhất:
- `index.html`
- `gis/master.geojson`

## Build lại GIS
Nếu thay `gis_master/master.kmz`, chạy:

```bash
npm install
npm run build
```

Build kiểm tra file KMZ, cú pháp KML và hình học của từng Placemark. Kết quả ghi số Placemark gốc, số đường rỗng và số Feature tạo được vào `metadata`. Ứng dụng đối chiếu `metadata.featureCount` với số Feature đã nhận.

Commit cả `gis_master/master.kmz` và `gis/master.geojson` để bản deploy tĩnh dùng cùng dữ liệu với Vercel. Vercel tự chạy `npm run build` trong quá trình deploy.
