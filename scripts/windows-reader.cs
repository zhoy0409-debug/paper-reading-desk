// Windows console entry point. Resource bytes come directly from the assembly.
using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;

[assembly: AssemblyCompany("a")]
[assembly: AssemblyProduct("Paper Reading Desk")]
[assembly: AssemblyTitle("Reading Desk")]

static class WindowsReader {
    static readonly Assembly Self = Assembly.GetExecutingAssembly();
    static readonly string Version = Self.GetName().Version.ToString(3);
    static string Hash(Stream input) {
        using (var sha = SHA256.Create())
            return BitConverter.ToString(sha.ComputeHash(input)).Replace("-", "").ToLowerInvariant();
    }

    static bool IsLink(string path) {
        return (File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0;
    }

    // Create only new files. Verify the same hashes when reusing an installation.
    static bool Resources(string root, bool write) {
        if (IsLink(root)) throw new IOException("An application folder cannot be a link.");
        if (write && Directory.GetFileSystemEntries(root).Length != 0)
            throw new IOException("An empty destination folder is required.");
        using (var list = new StreamReader(Self.GetManifestResourceStream("files.txt"))) {
            string line;
            while ((line = list.ReadLine()) != null) {
                string[] row = line.Split('\t');
                string path = Path.GetFullPath(Path.Combine(root, row[1]));
                if (!path.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("Invalid application file name.");
                string parent = Path.GetDirectoryName(path);
                if (write) {
                    Directory.CreateDirectory(parent);
                    if (IsLink(parent)) throw new IOException("Unexpected link in application folder.");
                    using (Stream src = Self.GetManifestResourceStream(row[1]))
                    using (var dst = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                        src.CopyTo(dst);
                }
                if (!File.Exists(path) || IsLink(path) || IsLink(parent)) return false;
                using (var src = File.OpenRead(path)) if (Hash(src) != row[0]) return false;
            }
        }
        return true;
    }

    static string Install(string key) {
        string local = Environment.GetEnvironmentVariable("LOCALAPPDATA");
        if (String.IsNullOrEmpty(local))
            local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        if (String.IsNullOrEmpty(local) || !Path.IsPathRooted(local))
            throw new IOException("Could not find the local application directory.");
        string store = Path.Combine(local, "ReadingDesk", "versions");
        Directory.CreateDirectory(store);
        if (IsLink(store)) throw new IOException("Unexpected link in application folder.");
        // Leave incomplete or locally modified copies untouched. A failed stage
        // never becomes the destination of a later launch.
        for (int i = 0; i < 100; i++) {
            string dir = Path.Combine(store, key + (i == 0 ? "" : "-" + i));
            if (Directory.Exists(dir)) {
                if (!IsLink(dir) && Resources(dir, false)) return dir;
                continue;
            }
            if (File.Exists(dir)) continue;
            string staging = Path.Combine(store, ".new-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(staging);
            Console.WriteLine("Preparing Reading Desk " + Version + " ...");
            if (!Resources(staging, true)) throw new InvalidDataException("File verification failed.");
            Directory.Move(staging, dir);
            return dir;
        }
        throw new IOException("No available application directory.");
    }

    static int AvailablePort() {
        for (int port = 4187; port < 4207; port++) {
            var probe = new TcpListener(IPAddress.Loopback, port);
            try {
                probe.ExclusiveAddressUse = true;
                probe.Start();
                return port;
            } catch (SocketException) {
                // A previous edition or a different application is still running.
            } finally { probe.Stop(); }
        }
        throw new IOException("No free local port. Close the previous reader or specify --port.");
    }

    static int Run(string[] args) {
        if (args.Length == 2 && args[0] == "--stage") {
            string dir = Path.GetFullPath(args[1]).TrimEnd(Path.DirectorySeparatorChar);
            if (!Directory.Exists(dir) || !Resources(dir, true))
                throw new IOException("Could not prepare the requested update.");
            return 0;
        }
        bool noBrowser = false;
        int port = 0;
        for (int i = 0; i < args.Length; i++) {
            if (args[i] == "--no-browser") noBrowser = true;
            else if (args[i] == "--port" && ++i < args.Length && Int32.TryParse(args[i], out port) &&
                     port > 0 && port <= 65535) continue;
            else throw new ArgumentException("Usage: Reading-Desk [--no-browser] [--port NUMBER]");
        }
        string key;
        using (var list = Self.GetManifestResourceStream("files.txt"))
            key = Version + "-" + Hash(list).Substring(0, 20);
        string name = @"Local\ReadingDesk-" + key;
        // Serialize first launch. Share only the selected loopback port during
        // the lifetime of this build so a second click reaches the same reader.
        using (var gate = new Mutex(false, name))
        using (var memory = System.IO.MemoryMappedFiles.MemoryMappedFile.CreateOrOpen(name + "-port", 4))
        using (var state = memory.CreateViewAccessor()) {
            Process process;
            try { gate.WaitOne(); } catch (AbandonedMutexException) { }
            try {
                int current = state.ReadInt32(0);
                if (current > 0 && current <= 65535) {
                    if (!noBrowser) Process.Start("http://127.0.0.1:" + current + "/");
                    return 0;
                }
                string folder = Install(key);
                if (port == 0) port = AvailablePort();
                string command = "portable_launcher.py --port " + port + (noBrowser ? " --no-browser" : "");
                Console.WriteLine("Reading Desk " + Version + "   http://127.0.0.1:" + port + "/");
                Console.WriteLine("Keep this window open while reading. Close it to stop the reader.");
                var info = new ProcessStartInfo(Path.Combine(folder, "runtime", "python.exe"), command);
                info.UseShellExecute = false;
                info.WorkingDirectory = folder;
                process = Process.Start(info);
                state.Write(0, port);
            } finally { gate.ReleaseMutex(); }
            using (process) {
                process.WaitForExit();
                return process.ExitCode;
            }
        }
    }
    static int Main(string[] args) {
        try { return Run(args); }
        catch (Exception ex) {
            Console.Error.WriteLine("Reading Desk: " + ex.Message);
            return 1;
        }
    }
}
