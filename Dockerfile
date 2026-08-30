# =======================================================
# TypeCraft — All-in-One Web Dockerfile (Multi-stage)
# =======================================================

# Stage 1: Build React Frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# Stage 2: Build & Publish .NET 8 Backend
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS dotnet-builder
WORKDIR /src

# Restore dependencies first for caching
COPY backend/src/TypeCraft.Domain/*.csproj backend/src/TypeCraft.Domain/
COPY backend/src/TypeCraft.Application/*.csproj backend/src/TypeCraft.Application/
COPY backend/src/TypeCraft.Infrastructure/*.csproj backend/src/TypeCraft.Infrastructure/
COPY backend/src/TypeCraft.API/*.csproj backend/src/TypeCraft.API/
RUN dotnet restore backend/src/TypeCraft.API/TypeCraft.API.csproj

# Copy source code
COPY backend/ ./backend/

# Copy Frontend build to wwwroot of .NET API
COPY --from=frontend-builder /app/frontend/dist ./backend/src/TypeCraft.API/wwwroot/

# Publish
WORKDIR /src/backend/src/TypeCraft.API
RUN dotnet publish -c Release -o /app/publish

# Stage 3: Final Runtime Image
FROM mcr.microsoft.com/dotnet/aspnet:8.0-alpine AS final
WORKDIR /app

# Install sqlite runtime dependencies (sqlite3 and libgdiplus if needed)
RUN apk add --no-cache icu-libs sqlite-libs

COPY --from=dotnet-builder /app/publish .

# Environment configuration
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false

# Expose default port
EXPOSE 8080

ENTRYPOINT ["dotnet", "TypeCraft.API.dll"]
