from fastapi import FastAPI
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi import Request
from app.database import init_db
from app.config import APP_DIR
from app.routes import imports, quotes
from app.routes.database import router as database_router

app=FastAPI(title='本地报价查询系统',version='2.0.0')
app.mount('/static',StaticFiles(directory=str(APP_DIR / 'static')),name='static')
templates=Jinja2Templates(directory=str(APP_DIR / 'templates'))
app.include_router(imports.router)
app.include_router(quotes.router)
app.include_router(database_router)

@app.on_event('startup')
def startup(): init_db()

@app.get('/',response_class=HTMLResponse)
def index(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"request": request},
    )
