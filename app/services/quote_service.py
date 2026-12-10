from app.database import connect

def latest_quotes(codes):
    out=[]
    with connect() as db:
        for code in codes:
            row=db.execute('''SELECT q.*,b.filename AS batch_filename FROM quotes q LEFT JOIN batches b ON b.id=q.batch_id
                WHERE q.product_code=? ORDER BY q.quote_date DESC,q.quote_time DESC,q.id DESC LIMIT 1''',(code,)).fetchone()
            out.append(dict(row) if row else None)
    return out

def history(code):
    with connect() as db:
        rows=db.execute('''SELECT q.*,b.filename FROM quotes q LEFT JOIN batches b ON b.id=q.batch_id
            WHERE q.product_code=? ORDER BY q.quote_date DESC,q.quote_time DESC,q.id DESC''',(code,)).fetchall()
        return [dict(x) for x in rows]
