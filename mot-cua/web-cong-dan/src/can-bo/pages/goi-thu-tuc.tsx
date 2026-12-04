// SPDX-FileCopyrightText: 2026 DTU_DZ_2
// SPDX-License-Identifier: GPL-3.0-or-later
// Trang quản lý Cắm / Rút nóng gói thủ tục dành cho Lãnh đạo xã:
// gọi /files/goi-thu-tuc, /files/goi-thu-tuc/nap (?mau=... hoặc tệp .zip), /files/goi-thu-tuc/{goi}/rut.
import {
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Loader2,
  PackageCheck,
  PackageMinus,
  PackagePlus,
  RefreshCw,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDuLieuCanBo } from "../du-lieu";
import type { DanhSachGoiThuTuc, GoiMauInfo, ThuTucGoi } from "../lib/api";

export function GoiThuTucTrang() {
  const { api } = useDuLieuCanBo();
  const [duLieu, datDuLieu] = useState<DanhSachGoiThuTuc | null>(null);
  const [dangTai, datDangTai] = useState(true);
  const [dangXuLy, datDangXuLy] = useState<string | null>(null);
  const [thongBao, datThongBao] = useState<{ loai: "ok" | "loi"; tieuDe: string; chiTiet?: string } | null>(null);
  const [xemTep, datXemTep] = useState<string | null>(null);
  const inputZip = useRef<HTMLInputElement | null>(null);

  const taiLai = useCallback(async () => {
    datDangTai(true);
    try {
      const kq = await api.dsGoiThuTuc();
      datDuLieu(kq);
    } catch (e) {
      datThongBao({
        loai: "loi",
        tieuDe: "Không tải được danh sách gói thủ tục",
        chiTiet: e instanceof Error ? e.message : String(e),
      });
    } finally {
      datDangTai(false);
    }
  }, [api]);

  useEffect(() => {
    document.title = "Gói thủ tục – Cổng cán bộ – Commune DX-OS";
    void taiLai();
  }, [taiLai]);

  async function camGoiMau(tenMau: string) {
    datDangXuLy(`nap:${tenMau}`);
    datThongBao(null);
    try {
      const kq = await api.napGoiMau(tenMau);
      datThongBao({
        loai: "ok",
        tieuDe: `Đã cắm gói ${kq.goi} (${kq.ma} – ${kq.ten})`,
        chiTiet: `Quy trình BPMN "${kq.quyTrinh}" (${kq.bpmnTrangThai === "moi" ? "deploy mới lên Flowable" : "đã có sẵn"}), ${kq.soNgayXuLy} ngày làm việc, ${kq.soThanhPhan} thành phần hồ sơ. Mở Cổng công dân là thấy ngay!`,
      });
      await taiLai();
    } catch (e) {
      datThongBao({
        loai: "loi",
        tieuDe: `Không cắm được gói ${tenMau}`,
        chiTiet: e instanceof Error ? e.message : String(e),
      });
    } finally {
      datDangXuLy(null);
    }
  }

  async function taiLenZip(e: React.ChangeEvent<HTMLInputElement>) {
    const tep = e.target.files?.[0];
    e.target.value = "";
    if (!tep) return;
    datDangXuLy("zip");
    datThongBao(null);
    try {
      const kq = await api.napGoiZip(tep);
      datThongBao({
        loai: "ok",
        tieuDe: `Đã cắm gói ${kq.goi} (${kq.ma} – ${kq.ten}) từ tệp ${tep.name}`,
        chiTiet: `BPMN ${kq.bpmnTrangThai === "moi" ? "deploy mới" : "không đổi"}, ${kq.soThanhPhan} thành phần hồ sơ.`,
      });
      await taiLai();
    } catch (err) {
      datThongBao({
        loai: "loi",
        tieuDe: `Gói trong tệp ${tep.name} không hợp lệ`,
        chiTiet: err instanceof Error ? err.message : String(err),
      });
    } finally {
      datDangXuLy(null);
    }
  }

  async function rutGoi(tt: ThuTucGoi) {
    if (!tt.goi) return;
    datDangXuLy(`rut:${tt.goi}`);
    datThongBao(null);
    try {
      const kq = await api.rutGoiThuTuc(tt.goi);
      datThongBao({
        loai: "ok",
        tieuDe: `Đã rút gói ${kq.goi} (${tt.ma}) khỏi danh mục`,
        chiTiet: "Thủ tục đã chuyển về trạng thái chưa cắm gói (hồ sơ cũ đã nộp vẫn được bảo toàn). Tải lại Cổng công dân sẽ không còn nộp trực tuyến thủ tục này.",
      });
      await taiLai();
    } catch (e) {
      datThongBao({
        loai: "loi",
        tieuDe: `Không rút được gói ${tt.goi}`,
        chiTiet: e instanceof Error ? e.message : String(e),
      });
    } finally {
      datDangXuLy(null);
    }
  }

  const ds = duLieu?.thuTuc ?? [];
  const mauMacDinh: GoiMauInfo | undefined = duLieu?.goiMau[0];
  const daCamMau = mauMacDinh ? ds.some((t) => t.goi === mauMacDinh.goi) : false;
  const soDaCam = ds.filter((t) => Boolean(t.goi)).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-black tracking-tight text-slate-950">Cắm / Rút nóng gói thủ tục</h1>
          <p className="text-sm text-slate-600">
            Mỗi thủ tục hành chính là một gói độc lập (YAML + JSON Schema + BPMN 2.0). Cắm hoặc rút gói không cần sửa mã nguồn, không cần khởi động lại hệ thống.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void taiLai()} disabled={dangTai || dangXuLy !== null}>
            <RefreshCw aria-hidden="true" className={dangTai ? "size-4 animate-spin" : "size-4"} />
            Làm mới
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href="/" target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" className="size-4" />
              Mở Cổng công dân
            </a>
          </Button>
        </div>
      </div>

      {thongBao && (
        <Alert variant={thongBao.loai === "loi" ? "destructive" : "default"} className={thongBao.loai === "ok" ? "border-teal-600/30 bg-teal-50/70 text-teal-950" : undefined}>
          {thongBao.loai === "ok" && <CheckCircle2 aria-hidden="true" className="size-4 text-teal-700" />}
          <AlertTitle className="font-bold">{thongBao.tieuDe}</AlertTitle>
          {thongBao.chiTiet && <AlertDescription>{thongBao.chiTiet}</AlertDescription>}
        </Alert>
      )}

      <Card className="border-teal-600/20 bg-white shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <PackagePlus aria-hidden="true" className="size-5 text-primary" />
            Cắm gói thủ tục mới
          </CardTitle>
          <CardDescription>
            Hệ thống tự động kiểm tra đủ 5 tệp cấu hình, kiểm chứng JSON Schema 2020-12, deploy BPMN 2.0 lên Flowable và ghi nhật ký kiểm toán.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {mauMacDinh && (
              <Button
                onClick={() => void camGoiMau(mauMacDinh.goi)}
                disabled={dangXuLy !== null || daCamMau}
                className="font-semibold"
              >
                {dangXuLy === `nap:${mauMacDinh.goi}` ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : daCamMau ? (
                  <PackageCheck aria-hidden="true" className="size-4" />
                ) : (
                  <PackagePlus aria-hidden="true" className="size-4" />
                )}
                {daCamMau
                  ? "Gói mẫu XNCT01 đã được cắm"
                  : "Cắm gói mẫu XNCT01 (Xác nhận thông tin cư trú)"}
              </Button>
            )}
            <input
              ref={inputZip}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={(e) => void taiLenZip(e)}
            />
            <Button variant="outline" onClick={() => inputZip.current?.click()} disabled={dangXuLy !== null}>
              {dangXuLy === "zip" ? (
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              ) : (
                <Upload aria-hidden="true" className="size-4" />
              )}
              Tải lên tệp .zip gói thủ tục
            </Button>
          </div>

          {mauMacDinh && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-600 uppercase">
                  <FileCode2 aria-hidden="true" className="size-4 text-primary" />
                  Cấu trúc 5 tệp thuần cấu hình của gói mẫu <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900">thu-tuc/{mauMacDinh.goi}/</code>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mauMacDinh.tep.map((ten) => (
                    <button
                      key={ten}
                      type="button"
                      onClick={() => datXemTep(xemTep === ten ? null : ten)}
                      className={`rounded-md border px-2 py-1 font-mono text-xs transition ${
                        xemTep === ten
                          ? "border-primary bg-primary text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {ten}
                    </button>
                  ))}
                </div>
              </div>
              {xemTep && mauMacDinh.noiDung[xemTep] && (
                <pre className="mt-3 max-h-72 overflow-auto rounded-lg bg-slate-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
                  {mauMacDinh.noiDung[xemTep]}
                </pre>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-white shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg">Danh mục thủ tục hiện hành</CardTitle>
              <CardDescription>
                {soDaCam}/{ds.length} thủ tục đang cắm gói trực tuyến (có quy trình BPMN trên Flowable).
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {dangTai && ds.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Đang tải danh mục gói thủ tục…</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold tracking-wider text-slate-500 uppercase">
                    <th className="py-2.5 pr-3">Mã</th>
                    <th className="py-2.5 pr-3">Tên thủ tục</th>
                    <th className="py-2.5 pr-3">Lĩnh vực</th>
                    <th className="py-2.5 pr-3">Thời hạn</th>
                    <th className="py-2.5 pr-3">Gói đang cắm</th>
                    <th className="py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ds.map((tt) => (
                    <tr key={tt.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-mono font-bold text-slate-900">{tt.ma}</td>
                      <td className="py-3 pr-3 font-medium text-slate-900">{tt.ten}</td>
                      <td className="py-3 pr-3 text-slate-600">{tt.linh_vuc?.ten ?? "–"}</td>
                      <td className="py-3 pr-3 tabular-nums text-slate-600">{tt.so_ngay_xu_ly} ngày</td>
                      <td className="py-3 pr-3">
                        {tt.goi ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge className="bg-teal-50 text-teal-800 ring-1 ring-teal-600/20 hover:bg-teal-50">
                              <PackageCheck aria-hidden="true" className="mr-1 size-3.5" />
                              {tt.goi}
                            </Badge>
                            {tt.goi_sha256 && (
                              <code className="font-mono text-xs text-slate-400">{tt.goi_sha256.slice(0, 8)}</code>
                            )}
                          </div>
                        ) : (
                          <Badge variant="outline" className="text-slate-500">
                            Chưa cắm gói (trực tiếp)
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {tt.goi ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void rutGoi(tt)}
                            disabled={dangXuLy !== null}
                            className="border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                          >
                            {dangXuLy === `rut:${tt.goi}` ? (
                              <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                            ) : (
                              <PackageMinus aria-hidden="true" className="size-3.5" />
                            )}
                            Rút gói
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
