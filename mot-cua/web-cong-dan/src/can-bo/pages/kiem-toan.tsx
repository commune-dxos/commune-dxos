// SPDX-FileCopyrightText: 2026 DTU_DZ_2
// SPDX-License-Identifier: GPL-3.0-or-later
// Trang Kiểm toán & Xác minh chữ ký số dành cho Lãnh đạo xã:
//   - Xác minh toàn vẹn chuỗi băm SHA-256 nhật ký kiểm toán (/api/rpc/xac_minh_kiem_toan)
//   - Xem 20 bản ghi nhật ký kiểm toán gần nhất (/api/nhat_ky_kiem_toan)
//   - Xác minh chữ ký số PAdES của tệp PDF (/files/xac-minh) bằng phiên đăng nhập hiện tại (không cần copy token).
import {
  CheckCircle2,
  FileCheck2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDuLieuCanBo } from "../du-lieu";
import type { BanGhiKiemToan, KetQuaKiemToan, KetQuaXacMinh } from "../lib/api";

function dinhDangLuc(iso: string) {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function KiemToanTrang() {
  const { api } = useDuLieuCanBo();
  const [ketQuaKt, datKetQuaKt] = useState<KetQuaKiemToan | null>(null);
  const [nhatKy, datNhatKy] = useState<BanGhiKiemToan[]>([]);
  const [dangKiemToan, datDangKiemToan] = useState(true);
  const [loiKt, datLoiKt] = useState<string | null>(null);

  const [tenTepPdf, datTenTepPdf] = useState<string | null>(null);
  const [ketQuaKy, datKetQuaKy] = useState<KetQuaXacMinh | null>(null);
  const [dangXacMinhPdf, datDangXacMinhPdf] = useState(false);
  const [loiPdf, datLoiPdf] = useState<string | null>(null);
  const inputPdf = useRef<HTMLInputElement | null>(null);

  const chayKiemToan = useCallback(async () => {
    datDangKiemToan(true);
    datLoiKt(null);
    try {
      const [xm, ds] = await Promise.all([api.xacMinhKiemToan(), api.nhatKyKiemToan(20)]);
      datKetQuaKt(xm);
      datNhatKy(ds);
    } catch (e) {
      datLoiKt(e instanceof Error ? e.message : String(e));
    } finally {
      datDangKiemToan(false);
    }
  }, [api]);

  useEffect(() => {
    document.title = "Kiểm toán & Xác minh – Cổng cán bộ – Commune DX-OS";
    void chayKiemToan();
  }, [chayKiemToan]);

  async function chonPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const tep = e.target.files?.[0];
    e.target.value = "";
    if (!tep) return;
    datTenTepPdf(tep.name);
    datDangXacMinhPdf(true);
    datLoiPdf(null);
    datKetQuaKy(null);
    try {
      const kq = await api.xacMinh(tep);
      datKetQuaKy(kq);
    } catch (err) {
      datLoiPdf(err instanceof Error ? err.message : String(err));
    } finally {
      datDangXacMinhPdf(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black tracking-tight text-slate-950">Kiểm toán & Xác minh chữ ký số</h1>
          <p className="text-sm text-slate-600">
            Đối soát toàn vẹn chuỗi băm SHA-256 nhật ký kiểm toán (bất biến trong PostgreSQL) và xác minh chữ ký số PAdES của tệp PDF ngay trên trình duyệt.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void chayKiemToan()} disabled={dangKiemToan}>
          <RefreshCw aria-hidden="true" className={dangKiemToan ? "size-4 animate-spin" : "size-4"} />
          Xác minh lại chuỗi băm
        </Button>
      </div>

      {/* 1. Xác minh chữ ký số PDF */}
      <Card className="border-teal-600/20 bg-white shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileCheck2 aria-hidden="true" className="size-5 text-primary" />
            Xác minh chữ ký số PDF (PAdES / CA nội bộ step-ca)
          </CardTitle>
          <CardDescription>
            Tải lên biên nhận, thông báo kết quả hoặc văn bản đi dạng PDF để kiểm tra chữ ký và phát hiện nếu tệp bị sửa đổi dù chỉ 1 byte.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputPdf}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => void chonPdf(e)}
            />
            <Button onClick={() => inputPdf.current?.click()} disabled={dangXacMinhPdf}>
              {dangXacMinhPdf ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              Chọn tệp PDF để xác minh chữ ký
            </Button>
            {tenTepPdf && <span className="text-sm font-medium text-slate-600">Tệp vừa kiểm tra: <code>{tenTepPdf}</code></span>}
          </div>

          {loiPdf && (
            <Alert variant="destructive">
              <ShieldAlert aria-hidden="true" className="size-4" />
              <AlertTitle>Không xác minh được tệp PDF</AlertTitle>
              <AlertDescription>{loiPdf}</AlertDescription>
            </Alert>
          )}

          {ketQuaKy && (
            <Alert
              variant={ketQuaKy.hopLe ? "default" : "destructive"}
              className={ketQuaKy.hopLe ? "border-teal-600/30 bg-teal-50/70 text-teal-950" : undefined}
            >
              {ketQuaKy.hopLe ? (
                <CheckCircle2 aria-hidden="true" className="size-4 text-teal-700" />
              ) : (
                <ShieldAlert aria-hidden="true" className="size-4" />
              )}
              <AlertTitle className="font-bold">
                {ketQuaKy.hopLe
                  ? "Chữ ký số HỢP LỆ & Tệp NGUYÊN VẸN (100%)"
                  : ketQuaKy.coChuKy
                    ? "CẢNH BÁO: Tệp đã bị sửa đổi hoặc chữ ký KHÔNG HỢP LỆ"
                    : "Tệp PDF này chưa có chữ ký số"}
              </AlertTitle>
              <AlertDescription className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
                <div><strong>Người ký / Cơ quan:</strong> {ketQuaKy.nguoiKy || "—"}</div>
                <div><strong>Toàn vẹn nội dung:</strong> {ketQuaKy.toanVen ? "Nguyên vẹn (true)" : "Không nguyên vẹn (false)"}</div>
                <div><strong>Tin cậy chứng thư CA:</strong> {ketQuaKy.tinCay ? "Khớp CA nội bộ (true)" : "Không khớp (false)"}</div>
                {ketQuaKy.phatHanh && (
                  <div>
                    <strong>Đối chiếu sổ phát hành:</strong>{" "}
                    {ketQuaKy.phatHanh.maHoSo ?? ketQuaKy.phatHanh.kyHieu ?? ketQuaKy.phatHanh.loai}
                  </div>
                )}
                <div className="sm:col-span-2">
                  <strong>SHA-256 tệp:</strong> <code className="break-all font-mono">{ketQuaKy.sha256}</code>
                </div>
                {ketQuaKy.loi && (
                  <div className="sm:col-span-2"><strong>Chi tiết:</strong> {ketQuaKy.loi}</div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* 2. Kết quả xác minh chuỗi băm kiểm toán */}
      <Card className="bg-white shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck aria-hidden="true" className="size-5 text-primary" />
            Trạng thái chuỗi băm Nhật ký kiểm toán (SHA-256)
          </CardTitle>
          <CardDescription>
            Kiểm tra nối tiếp từng bản ghi qua RPC <code>/api/rpc/xac_minh_kiem_toan</code>. Trigger PostgreSQL chặn sửa/xóa kể cả tài khoản superuser.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {loiKt && (
            <Alert variant="destructive">
              <AlertTitle>Lỗi kiểm tra nhật ký kiểm toán</AlertTitle>
              <AlertDescription>{loiKt}</AlertDescription>
            </Alert>
          )}

          {ketQuaKt && (
            <div
              className={`rounded-xl border p-4 ${
                ketQuaKt.hopLe
                  ? "border-teal-600/30 bg-teal-50/70 text-teal-950"
                  : "border-rose-300 bg-rose-50 text-rose-950"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {ketQuaKt.hopLe ? (
                    <CheckCircle2 aria-hidden="true" className="size-5 text-teal-700" />
                  ) : (
                    <ShieldAlert aria-hidden="true" className="size-5 text-rose-700" />
                  )}
                  <span className="text-base font-bold">
                    {ketQuaKt.hopLe ? "Chuỗi băm HỢP LỆ — Không phát hiện giả mạo" : "CẢNH BÁO: Chuỗi băm bị đứt / giả mạo"}
                  </span>
                </div>
                <Badge className={ketQuaKt.hopLe ? "bg-teal-700 text-white" : "bg-rose-700 text-white"}>
                  {ketQuaKt.sttCuoi} bản ghi đã xác minh
                </Badge>
              </div>
              <div className="mt-2.5 text-xs">
                <strong>Mã băm cuối chuỗi (STT #{ketQuaKt.sttCuoi}):</strong>{" "}
                <code className="break-all font-mono">{ketQuaKt.bamCuoi}</code>
              </div>
              {ketQuaKt.loi && (
                <div className="mt-1 text-xs font-semibold text-rose-800">
                  Lỗi tại bản ghi #{ketQuaKt.loi.stt}: {ketQuaKt.loi.moTa}
                </div>
              )}
            </div>
          )}

          {/* Bảng 20 bản ghi gần nhất */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold tracking-wider text-slate-500 uppercase">
                  <th className="py-2.5 pr-3">STT</th>
                  <th className="py-2.5 pr-3">Thời điểm</th>
                  <th className="py-2.5 pr-3">Hành động</th>
                  <th className="py-2.5 pr-3">Đối tượng</th>
                  <th className="py-2.5 pr-3">Vai trò</th>
                  <th className="py-2.5">Mã băm SHA-256</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dangKiemToan && nhatKy.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-500">
                      Đang xác minh chuỗi băm kiểm toán…
                    </td>
                  </tr>
                ) : (
                  nhatKy.map((b) => (
                    <tr key={b.stt} className="hover:bg-slate-50/70">
                      <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-slate-900">#{b.stt}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap text-xs text-slate-600">{dinhDangLuc(b.luc)}</td>
                      <td className="py-2.5 pr-3">
                        <Badge variant="outline" className="font-mono text-xs">
                          {b.hanh_dong}
                        </Badge>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">{b.doi_tuong}</td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">{b.vai_tro}</td>
                      <td className="py-2.5 font-mono text-xs text-slate-500">{b.bam.slice(0, 16)}…</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
