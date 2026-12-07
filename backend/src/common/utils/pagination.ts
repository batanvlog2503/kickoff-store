// Tiện ích phân trang dùng chung cho mọi module

const DEFAULT_PAGE = 1; // không gửi page thì lấy trang 1
const DEFAULT_LIMIT = 10; // không gửi limit thì mỗi trang 10 dòng
const MAX_LIMIT = 40; // mỗi trang tối đa 50 dòng, tránh client xin quá nhiều

// client gửi
export type PageParams = {
  page: number; // trang hiện tại (bắt đầu từ 1)
  limit: number; // số dòng mỗi trang
  skip: number; // số dòng bỏ qua ở đầu, truyền cho TypeORM
  take: number; // số dòng lấy, truyền cho TypeORM
};

// client nhận lại từ server
export type PageMeta = {
  page: number;
  limit: number;
  total: number; // tổng số dòng thỏa điều kiện (không chỉ trang này)
  totalPages: number; // tổng số trang
};

// Biến page/limit client gửi lên thành số hợp lệ.
// Pipe validation của repo không transform và không gán mặc định, nên giá trị nhận được
// có thể là undefined hoặc chuỗi ("2"): ép kiểu và kẹp vào khoảng cho phép ở đây.
export function getPageParams(page?: unknown, limit?: unknown): PageParams {
  // ----- Bước 1: làm sạch page -----
  // Number() đổi chuỗi sang số: Number('3') = 3, Number('abc') = NaN, Number(undefined) = NaN
  let safePage = Math.floor(Number(page));
  // Không phải số hợp lệ (NaN) hoặc nhỏ hơn 1 thì dùng trang mặc định
  if (!Number.isFinite(safePage) || safePage < 1) {
    safePage = DEFAULT_PAGE; //trang 1
  }

  // ----- Bước 2: làm sạch limit -----
  let safeLimit = Math.floor(Number(limit));
  // Không hợp lệ hoặc nhỏ hơn 1 thì dùng mặc định
  // không có saf
  if (!Number.isFinite(safeLimit) || safeLimit < 1) {
    safeLimit = DEFAULT_LIMIT; // mặc định là 10
  }
  // Xin quá nhiều thì cắt xuống mức tối đa
  if (safeLimit > MAX_LIMIT) {
    // nếu lớn hơn 40 thì max limit chỉ là 40
    safeLimit = MAX_LIMIT;
  }

  // ----- Bước 3: tính số dòng cần bỏ qua -----
  // Trang 1 bỏ 0 dòng, trang 2 bỏ `limit` dòng, trang 3 bỏ 2 * limit dòng...
  const skip = (safePage - 1) * safeLimit;

  return {
    page: safePage,
    limit: safeLimit,
    skip,
    take: safeLimit,
  };
}

// từ server trả cho client
// Thông tin phân trang trả về cho client, sau khi đã biết tổng số dòng
export function getPageMeta(params: PageParams, total: number): PageMeta {
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.ceil(total / params.limit),
  };
}
