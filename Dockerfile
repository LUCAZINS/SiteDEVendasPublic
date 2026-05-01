FROM mcr.microsoft.com/dotnet/sdk:10.0 AS frontend-build
WORKDIR /src/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./
RUN npm run build -- --configuration production

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-build
WORKDIR /src

COPY BackEndSite1.csproj ./
RUN dotnet restore BackEndSite1.csproj

COPY . ./

RUN dotnet publish BackEndSite1.csproj -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

COPY --from=backend-build /app/publish ./
COPY --from=frontend-build /src/frontend/dist/frontend/browser ./wwwroot

EXPOSE 8080

ENTRYPOINT ["sh", "-c", "dotnet BackEndSite1.dll --urls http://0.0.0.0:${PORT:-8080}"]