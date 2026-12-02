// TỰ SINH bởi AIOS teaching/general/test-xep-lop/xuat_web.py — không sửa tay.
// CHỈ dùng ở máy chủ (route nộp bài). Không import vào component chạy trên trình duyệt.
export interface CauDich { so: number; vi: string; cauTruc: string; mau: string; chapNhan: string; loiDienHinh: string }

export const DICH_34: CauDich[] = [
 {
  "so": 43,
  "vi": "Em gái tôi thường đi học bằng xe đạp.",
  "cauTruc": "Hiện tại đơn ngôi thứ 3 (-s) + trạng từ tần suất đứng trước động từ thường (Kỳ 1 · Type 2, Type 4)",
  "mau": "My (younger) sister usually goes to school by bike.",
  "chapNhan": "My sister often cycles / rides her bike to school. · My little sister usually goes to school by bicycle.",
  "loiDienHinh": "My sister usually go to school by bike. · My sister goes usually to school by bike."
 },
 {
  "so": 44,
  "vi": "Tôi thích xem phim ở nhà hơn là đi rạp vì nó rẻ hơn.",
  "cauTruc": "prefer V-ing to V-ing / so sánh hơn (Kỳ 1 · Type 1)",
  "mau": "I prefer watching films at home to going to the cinema because it is cheaper.",
  "chapNhan": "I like watching movies at home more than going to the cinema because it's cheaper. · I prefer to watch films at home rather than go to the cinema because it is cheaper.",
  "loiDienHinh": "... because it cheaper. · ... because it is more cheap. · I prefer watch films ..."
 },
 {
  "so": 45,
  "vi": "Cuối tuần trước, gia đình tôi đã về quê thăm ông bà.",
  "cauTruc": "Quá khứ đơn, động từ bất quy tắc + to V chỉ mục đích (Kỳ 1 · Type 8)",
  "mau": "Last weekend, my family went back to our hometown to visit my grandparents.",
  "chapNhan": "Last weekend, my family visited my grandparents in our hometown. · ... went to the countryside to see my grandparents.",
  "loiDienHinh": "Last weekend, my family go back to our hometown ... · ... went back hometown for visit my grandparents."
 },
 {
  "so": 46,
  "vi": "Tôi đã học tiếng Anh được ba năm nhưng vẫn chưa tự tin khi nói.",
  "cauTruc": "Hiện tại hoàn thành + for; but … still (câu trần — đầu khoá Cơ Bản dạy lại thì này)",
  "mau": "I have learned English for three years, but I am still not confident when I speak.",
  "chapNhan": "I've been learning English for three years, but I'm still not confident speaking it. · ... but I still don't feel confident when I speak.",
  "loiDienHinh": "I learn English for three years ... · I have learned English since three years ... · ... but I still not confident ..."
 }
]
