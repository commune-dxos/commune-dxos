// SPDX-FileCopyrightText: 2026 DTU_DZ_2
// SPDX-License-Identifier: GPL-3.0-or-later
import { describe, expect, it, vi } from "vitest";
import { LoiApi } from "./api";
import { docCauHinh } from "./cau-hinh";
import { ApiDocGiayTo, type DocGiayTo, type KetQuaDocThu } from "./doc-giay-to";

const cauHinh = docCauHinh({ VITE_GATEWAY_URL: "http://cong.vi.du:9080" });
const KQ: KetQuaDocThu = {
  loai: "giay_to_tuy_than",
  truong: { ho_ten: { gia_tri: "Trần Văn Mẫu", tin_cay: 0.95, can_kiem_tra: false } },
};
const DOC: DocGiayTo = {
  tep_id: "t1",
  ho_so_id: "h1",
  loai: "giay_to_tuy_than",
  trang_thai: "cho_xac_nhan",
  truong_may: KQ.truong,
  mo_hinh: { ocr: "ok" },
  doc_luc: "2026-11-29T00:00:00Z",
  loi_doc: null,
  truong_cong_dan: null,
  truong_xac_nhan: null,
  truong_da_sua: null,
  xac_nhan_boi_sub: null,
  xac_nhan_luc: null,
};

describe("ApiDocGiayTo polling", () => {
  it("docThu gửi nen=1 và poll tới khi xong", async () => {
    const goi = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ tac_vu_id: "job-1", trang_thai: "dang_doc" }), { status: 202 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ tac_vu_id: "job-1", trang_thai: "dang_doc" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ tac_vu_id: "job-1", trang_thai: "xong", ket_qua: KQ }), { status: 200 }));
    const api = new ApiDocGiayTo("tk", cauHinh, goi, 0);
    const kq = await api.docThu("giay_to_tuy_than", new File(["x"], "cccd.png", { type: "image/png" }));
    expect(kq).toEqual(KQ);
    expect(goi.mock.calls[0][0]).toBe("http://cong.vi.du:9080/files/doc-giay-to?loai=giay_to_tuy_than&nen=1");
    expect(goi.mock.calls[1][0]).toBe("http://cong.vi.du:9080/files/doc-giay-to/tac-vu/job-1");
  });

  it("docLai ném LoiApi theo mã lỗi tác vụ khi thất bại", async () => {
    const goi = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ tac_vu_id: "job-2", trang_thai: "dang_doc" }), { status: 202 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ tac_vu_id: "job-2", trang_thai: "loi", status: 504, loi: "Dịch vụ OCR đang bận" }), { status: 200 }),
      );
    const api = new ApiDocGiayTo("tk", cauHinh, goi, 0);
    const err = await api.docLai("t1").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(LoiApi);
    expect((err as LoiApi).trangThai).toBe(504);
    expect((err as LoiApi).message).toBe("Dịch vụ OCR đang bận");
  });

  it("tương thích khi backend trả trực tiếp kết quả đọc lại không qua tác vụ", async () => {
    const goi = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify(DOC), { status: 200 }));
    const api = new ApiDocGiayTo("tk", cauHinh, goi, 0);
    expect(await api.docLai("t1")).toEqual(DOC);
  });
});
