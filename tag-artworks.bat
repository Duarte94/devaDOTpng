@echo off
setlocal
cd /d "%~dp0"
title Etiquetador de obras - devaDOTpng

where corepack >nul 2>nul
if %errorlevel%==0 goto use_corepack
where pnpm >nul 2>nul
if %errorlevel%==0 goto use_pnpm
node scripts\tag-artworks.mjs
goto end

:use_corepack
call corepack pnpm tag-artworks
goto end

:use_pnpm
call pnpm tag-artworks
goto end

:end
echo.
echo El etiquetador se cerro. Podes cerrar esta ventana.
pause
