"""价格与折扣统一规则。上传、手动新增、编辑均调用本模块。"""

def number(value):
    try:
        if value is None or str(value).strip() == "": return None
        return float(str(value).replace(",", "").replace("￥", "").replace("¥", "").replace("元", "").strip())
    except (TypeError, ValueError): return None


def factor(value):
    """52折/52 -> 0.52；0.52 -> 0.52。"""
    try:
        if value is None or str(value).strip() == "": return None
        n = float(str(value).strip().replace("折", ""))
        return n / 100 if n > 1 else n
    except (TypeError, ValueError): return None


def fmt(value):
    if value is None: return ""
    return f"{value:.4f}".rstrip("0").rstrip(".")


def normalize_quote(data):
    """返回统一字段。两方均提供但不一致时，原始采购价/折扣不动，不自动推算覆盖。"""
    d = dict(data)
    price = number(d.get("market_price"))
    purchase_raw = d.get("purchase_price", "")
    factor_raw = d.get("discount_factor")
    if factor_raw in (None, ""):
        factor_raw = d.get("discount", "")
    f = factor(factor_raw)
    purchase = number(purchase_raw)
    # 只有一方缺失时才补算；双方都存在时不做一致性修正。
    if purchase is None and f is not None and price is not None:
        purchase = price * f
        d["purchase_price"] = fmt(purchase)
    elif f is None and purchase is not None and price not in (None, 0):
        f = purchase / price
    d["discount_factor"] = f
    if d.get("discount") in (None, "") and f is not None:
        d["discount"] = fmt(f * 100) + "折"
    rec = None if f is None else (0.60 if f <= 0.52 else min(f + 0.05, 1.0))
    d["recommended_discount_factor"] = rec
    d["recommended_discount"] = fmt(rec * 100) + "折" if rec is not None else ""
    d["recommended_price"] = fmt(price * rec) if price is not None and rec is not None else ""
    return d
