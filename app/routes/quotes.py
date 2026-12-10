from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.database import connect, backup_database
from app.services.pricing import normalize_quote
from app.services.quote_service import latest_quotes, history

router = APIRouter(prefix='/api/quotes', tags=['报价查询'])

class QuoteEdit(BaseModel):
    product_code: str
    product_name: str = ''
    market_price: str = ''
    discount: str = ''
    discount_factor: Optional[float] = None
    purchase_price: str = ''
    lead_time: str = ''
    quote_date: str = ''
    quote_time: str = ''
    salesperson: str = ''
    raw_quote: str = ''

@router.get('/search')
def search(codes: str):
    parts=[x.strip() for x in codes.replace(';',',').replace('，',',').replace('；',',').split(',')]
    parts=[x for x in parts if x]
    result=latest_quotes(parts[:200])
    return [{'requested_code':c,'quote':q} for c,q in zip(parts[:200],result)]

@router.get('/history/{code}')
def get_history(code:str): return history(code)

@router.put('/{quote_id}')
def edit_quote(quote_id:int, data:QuoteEdit):
    d=normalize_quote(data.model_dump())
    with connect() as db:
        cur=db.execute('''UPDATE quotes SET product_code=?,product_name=?,market_price=?,discount=?,discount_factor=?,purchase_price=?,
            recommended_discount_factor=?,recommended_discount=?,recommended_price=?,lead_time=?,quote_date=?,quote_time=?,salesperson=?,raw_quote=? WHERE id=?''',
            (d['product_code'],d['product_name'],d['market_price'],d['discount'],d['discount_factor'],d['purchase_price'],
             d['recommended_discount_factor'],d['recommended_discount'],d['recommended_price'],d['lead_time'],d['quote_date'],
             d['quote_time'],d['salesperson'],d['raw_quote'],quote_id))
        if not cur.rowcount: raise HTTPException(404,'报价记录不存在')
    return {'ok':True}

@router.delete('/{quote_id}')
def delete_quote(quote_id:int):
    backup = backup_database('before_single_delete')
    with connect() as db:
        cur=db.execute('DELETE FROM quotes WHERE id=?',(quote_id,))
        if not cur.rowcount: raise HTTPException(404,'报价记录不存在')
    return {'ok':True,'backup':backup}
