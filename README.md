# ONYX CONTROL

A native Windows desktop command center built with Electron.

## Features
- Live CPU and memory usage, detected GPU utilization where supported
- Hardware overview and storage volume usage
- Quick links to Windows Display, Sound, Power, Gaming, Network and Startup settings
- Launch Task Manager, Device Manager, DirectX Diagnostic and File Explorer
- Open Downloads and Startup folders

## Requirements
- Windows 10 or Windows 11
- Node.js 20 or newer for development

## Run locally
```cmd
npm install
npm start
```

## Build Windows installers
```cmd
npm run build
```
Build output is written to `dist/`.

## Notes
GPU utilization and CPU temperature depend on hardware, drivers and sensor support. Unsupported readings are shown as unavailable. ONYX CONTROL does not change system power plans, kill processes, or modify startup entries automatically; it opens the relevant Windows controls instead.
