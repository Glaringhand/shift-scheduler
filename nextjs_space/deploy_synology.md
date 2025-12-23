# 🐳 Deploying Shift Scheduler to Synology NAS

This guide will walk you through deploying the Shift Scheduler application to your Synology NAS using **Container Manager** (formerly Docker) and setting up a **Reverse Proxy** for secure access.

---

## ✅ Prerequisites

1.  **Synology NAS** with Container Manager installed.
2.  **SSH Access** enabled on your NAS (for initial setup/commands).
3.  **Domain Name** (optional but recommended) pointing to your NAS IP (e.g., `shift.yourdomain.com`).

---

## 📂 Step 1: Prepare Files

1.  Open **File Station** on your Synology NAS.
2.  Navigate to the `docker` shared folder.
3.  Create a new folder named `shift-scheduler`.
4.  Upload the following files from your project to this folder:
    *   `Dockerfile`
    *   `docker-compose.yml`
    *   `package.json`
    *   `yarn.lock`
    *   `next.config.js`
    *   `tsconfig.json`
    *   `tailwind.config.ts`
    *   `postcss.config.js`
    *   `prisma/` (Entire folder)
    *   `public/` (Entire folder)
    *   `app/` (Entire folder)
    *   `components/` (Entire folder)
    *   `lib/` (Entire folder)
    *   `hooks/` (Entire folder)
    *   `scripts/` (Optional, if used)
    *   `.env.production` (Create this based on your secrets)

> **💡 Note:** For a "Clean" deployment, you essentially need the entire source code because Docker builds the app from source. If you prefer to build the image on your computer and push it to a registry (like Docker Hub), you would only need the `docker-compose.yml` on the NAS. **Since this guide assumes a direct build on the NAS, upload the entire `nextjs_space` content.**

---

## 🛠️ Step 2: Create Project in Container Manager

1.  Open **Container Manager** on your Synology NAS.
2.  Go to the **Project** tab.
3.  Click **Create**.
4.  **Project Name**: `shift-scheduler`
5.  **Path**: Browse and select the `docker/shift-scheduler` folder you created.
6.  **Source**: Select "Create docker-compose.yml" (It allows you to edit the one you uploaded, or it might auto-detect the existing one if you point to the path. If it asks, ensure the content matches your `docker-compose.yml`).
7.  **Click Next/Done**. Container Manager will now build the image and start the containers.
    *   *This process might take 5-10 minutes initially as it downloads the Node.js image and installs dependencies.*

---

## ⚙️ Step 3: Initialize Database

Once the containers are running (Status: Green/Healthy), you need to initialize the database schema.

1.  SSH into your Synology NAS (or use the Terminal tab in Container Manager for the `shift-scheduler-app` container if available).
    *   *SSH Example:* `ssh your_admin_user@your-nas-ip -p 22`
2.  Find the container ID:
    ```bash
    sudo docker ps
    # Look for the container name 'shift-scheduler-app'
    ```
3.  Run the Prisma setup commands inside the container:
    ```bash
    # Execute migration (Creates tables)
    sudo docker exec -it shift-scheduler-app npx prisma migrate deploy

    # (Optional) Seed initial data if you have seeds
    # sudo docker exec -it shift-scheduler-app npx prisma db seed
    ```

---

## 🌐 Step 4: Setup Reverse Proxy (HTTPS)

To access your app securely from the internet without exposing port 3000 directly.

1.  Open **Control Panel** -> **Login Portal** -> **Advanced**.
2.  Click **Reverse Proxy**.
3.  Click **Create**.
4.  **General**:
    *   **Description**: Shift Scheduler
    *   **Source**:
        *   Protocol: `HTTPS`
        *   Hostname: `shift.yourdomain.com` (Your domain)
        *   Port: `443`
    *   **Destination**:
        *   Protocol: `HTTP`
        *   Hostname: `localhost`
        *   Port: `3000`
5.  **Custom Header** tab:
    *   Click **Create** -> **WebSocket**. (Important for Next.js hot reloading or real-time features if any).
6.  Click **Save**.

**SSL Certificate:**
1.  Go to **Control Panel** -> **Security** -> **Certificate**.
2.  Make sure you have a valid certificate for `shift.yourdomain.com` (Let's Encrypt is free on Synology).
3.  Click **Settings** (Configure).
4.  Find your "Shift Scheduler" proxy entry and ensure the correct certificate is assigned to it.

---

## 🚀 Future Upgrades

To update the application when you have new code (features/bugfixes):

1.  **Upload Code**: Overwrite the files in `docker/shift-scheduler` with your new code.
2.  **Rebuild**:
    *   Open **Container Manager**.
    *   Go to **Project**.
    *   Select `shift-scheduler`.
    *   Click **Action** -> **Build**. (This forces a rebuild of the Docker image with new code).
    *   Once built, it will restart automatically.
3.  **Database Updates**:
    *   If you changed the `schema.prisma`, run the migration command again via SSH (Step 3).

---

## ⚠️ Important Notes

*   **Secrets**: Change `NEXTAUTH_SECRET` and `POSTGRES_PASSWORD` in `docker-compose.yml` to secure values immediately!
*   **Backups**: Use **Hyper Backup** to backup the `docker/shift-scheduler` folder. The database data is stored in a Docker Volume (`shift-scheduler_postgres_data`), which requires specific backup strategies (e.g., `pg_dump` tasks) if you want to be 100% safe, or use Hyper Backup on the volume data if accessible.
