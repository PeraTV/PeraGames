# PeraGames

[Leia em português](README.md) · [GitHub releases](https://github.com/PeraTV/PeraGames/releases)

PeraGames brings PC games, emulators, and store shortcuts together in one library. Use the desktop interface or switch to TV Mode with a keyboard, mouse, or controller.

![PeraGames home screen in Wine and Amber](docs/screenshots/home-wine-amber.png)

## What's new in 0.22.11

- TV Mode shows uninstalled game covers in grayscale by default. Choose **Appearance** in TV Mode to enable colored covers.
- **Check for updates** shows the release notes before installation. When PeraGames reopens after an update, the same window shows what changed in the installed version.
- Use the on-screen arrows, keyboard, or analog stick to browse the Gallery. The controller can also navigate settings and adjust zoom. TV Mode buttons follow the selected palette.
- Game details offer a cover picker with online previews and SteamGridDB integration.

[Download PeraGames 0.22.11](https://github.com/PeraTV/PeraGames/releases/tag/v0.22.11) · [Report a problem](https://github.com/PeraTV/PeraGames/issues)

## Installation and updates

Choose the installer for your system on the releases page. After installation, use the download icon in the PeraGames header to **check for app updates**. The **Refresh** button in the library rescans your game catalog.

| System | First installation | Updates |
| --- | --- | --- |
| Windows x64 | Run the published .exe installer. | The app downloads and opens the new installer. |
| Linux x64 or ARM64 | With Flatpak installed, open the .flatpak bundle for your architecture. Flathub provides the runtime. | The app downloads the new bundle and asks Flatpak to install it. |
| macOS Intel or Apple Silicon | Open the universal .dmg and drag PeraGames to Applications. | In-app installation is available for releases signed for distribution. |

The interface follows your system language. PeraGames opens in Portuguese on Portuguese systems and in English on other systems.

### Linux installation from the terminal

The same bundle works on BigGnome, Manjaro, and other distributions with Flatpak. KDE Plasma and GNOME are desktop environments. Use the command for the distribution that runs your desktop.

| Distribution | If the `flatpak` command is missing |
| --- | --- |
| BigGnome or Manjaro | `sudo pacman -S flatpak` |
| KDE neon, Kubuntu, Ubuntu, or Debian | `sudo apt update && sudo apt install flatpak` |
| Fedora, including Fedora KDE Plasma | `sudo dnf install flatpak` |

Download the `.flatpak` bundle from the [latest release](https://github.com/PeraTV/PeraGames/releases/latest) and run:

```sh
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install --user ~/Downloads/PeraGames-Linux-x64.flatpak
flatpak run io.github.PeraTV.PeraGames
```

Use the x64 bundle if `uname -m` prints `x86_64`. If it prints `aarch64`, use `PeraGames-Linux-arm64.flatpak` instead. Adjust `~/Downloads` if you saved the file elsewhere. A software manager with Flatpak support can also open the downloaded file. [Distribution-specific setup instructions](https://flathub.org/en/setup).

### Proton, Epic Games, GOG, and Amazon Games on Linux

- In **Library → Add game**, select the game's `.exe`. Open **Proton compatibility** in the game's details to select a detected version, add your own Proton folder, or use an existing Wine prefix. **Automatic GE-Proton** uses the newest version found on the computer. If none is installed, PeraGames downloads and verifies the official package before starting [UMU](https://github.com/Open-Wine-Components/umu-launcher). **Check for GE-Proton releases** shows the latest published version.
- Use **Game launch options** to save arguments, environment variables, or a compatibility ID per game. **Components and prefix recovery** installs Winetricks dependencies into a copy and lets you recreate or return to the previous prefix. For the Epic edition of 20XX, it suggests `d3dcompiler_43` and `d3dx9_43`.
- Open **Stores → Epic Games/GOG → Store library**, sign in through your browser, and paste the resulting code or callback URL in PeraGames. Epic uses [Legendary](https://github.com/legendary-gl/legendary), and GOG uses [gogdl](https://github.com/Heroic-Games-Launcher/heroic-gogdl). Install the components on the host and make `legendary`, `gogdl`, and `umu-run` available on PATH. Install or update compatible titles from the store library. Installed titles appear in the PeraGames library with per-game Proton settings.
- For Steam titles, open the game details and select **Proton**. Exit Steam from **Steam → Exit** before choosing a version or importing a Proton folder. The per-game selection takes effect the next time Steam starts.
- The **Proton** button is visible for every PC game on Linux. For a local game that launches natively, use **Choose a Windows executable** to link the `.exe` and run that build with Proton. Use **Use the original executable** to switch back to the native build.
- In **Library → Add game**, select Windows or Linux, enter a name, and choose the executable. For Windows, you can also select Wine or Proton and choose an existing or empty prefix. **Run installer first** runs the installer in that prefix. When it finishes, select the installed executable and save it to your library. Launch arguments, MangoHud, and GameMode can be configured for local games. MangoHud and GameMode use commands installed on the host.
- Under **Stores**, **Install on Linux** installs Flathub applications through the system Flatpak. For other providers, PeraGames opens the installation page and offers **Copy link**.
- To change the executable or launch options for an existing local game, open its details and choose **Edit launch settings**.
- Open **Library → Game accounts** to connect or sync Epic Games and GOG. Titles awaiting installation appear with grayscale covers and an **Install game** button. Use **All games**, **Installed**, or **Not installed** to filter the library.

#### Windows games outside Steam

1. Open the game details and choose **Proton compatibility**. Select **Automatic GE-Proton** or an installed version. The choice is saved per game. **Game launch options** accepts one argument per line, environment variables as `NAME=value`, and a Steam AppID or UMU ID.
2. If a game needs a Windows library, open **Prefix components and recovery**. Review the suggested components and confirm installation with Winetricks. The optional Epic **20XX** profile suggests `umu-322110`, `d3dcompiler_43`, and `d3dx9_43`. The tested edition stored its video settings in `Documents/20XX/20XXv096.opt` in the Windows profile.
3. Close the game before installing components, recreating a prefix, or restoring one. Installation works on a copy and recreation starts with an empty prefix. **Restore previous prefix** switches to the backup and keeps the current prefix available. Old saves inside a recreated prefix become available when you restore the previous prefix or copy them manually. Managed prefixes and backups live under `~/.var/app/io.github.PeraTV.PeraGames/config/PeraGames/prefixes/` in Flatpak or `$XDG_CONFIG_HOME/PeraGames/prefixes/` on native Linux installs. A custom prefix may use a different folder. Games may also save outside the prefix or use cloud storage.
4. If a game fails to start, open **Diagnose game** and select **Copy safe report**. The check covers paths, host access, runtime, Vulkan, 32-bit libraries, and known components. The report includes check results and the last failed stage without personal paths, arguments, or credentials.

Epic uses Legendary, GOG uses gogdl, and Amazon Games uses Nile. PeraGames uses UMU for Windows games launched with Proton. Compatibility depends on the game, graphics drivers, and installed components. Unsupported anti-cheat may prevent startup or online play.

For **EA app**, **Battle.net**, and **Ubisoft Connect** on Linux, open the store details and use **Download Windows installer**. Then open **Configure with Wine or Proton**, choose a runner, and select **Run installer first**. If the launcher opens automatically, close it after installation. PeraGames looks for the executable in the same prefix. Confirm the path and save to open the launcher from **Stores**. Sign-in and game compatibility depend on the launcher, runner, and installed version.

## Library and customization

To configure SteamGridDB, open **Settings → Integrations → Get a key from SteamGridDB** and sign in with Steam. In SteamGridDB preferences, open **API**, select **Generate API Key**, and copy the key. Return to PeraGames, paste it into **SteamGridDB API key**, and select **Save key**.

| **Wine and Amber · Original palette** | **Ocean Blue · Alternate palette** |
| --- | --- |
| ![Home in Wine and Amber](docs/screenshots/home-wine-amber.png) | ![Home in Ocean Blue](docs/screenshots/home-ocean-blue.png) |
| ![Settings in Wine and Amber](docs/screenshots/settings-wine-amber.png) | ![Settings in Ocean Blue](docs/screenshots/settings-ocean-blue.png) |

| **PC library** | **Emulation hub** |
| --- | --- |
| ![PC library in Ocean Blue](docs/screenshots/library-ocean-blue.png) | ![Emulation hub in Ocean Blue](docs/screenshots/emulators-ocean-blue.png) |
| **Game details**<br>![Game details in Ocean Blue](docs/screenshots/game-details-ocean-blue.png) | **Stores and tools**<br>![Stores and tools](docs/screenshots/stores.jpg) |
| **Custom spotlight**<br>![Spotlight settings](docs/screenshots/spotlight.jpg) | **Color palettes**<br>![Color palettes](docs/screenshots/palettes.jpg) |
| **Game accounts**<br>![Game account settings](docs/screenshots/game-accounts.jpg) | **TV Mode startup**<br>![TV Mode startup settings](docs/screenshots/tv-startup.jpg) |

Use **Add game** in the library to register an executable or shortcut. Open **Emulators** to import ROMs and browse systems. Store and emulator availability depends on your operating system.

### Frosted glass and controller shortcut

In **Settings → Appearance**, turn on frosted glass for the desktop, the Settings window, or both. Use the **Blur strength** slider to adjust the effect.

| **Home with frosted glass · Violet** | **Settings with frosted glass · Violet** |
| --- | --- |
| ![PeraGames home with frosted glass](docs/screenshots/home-violet-glass.png) | ![Blur strength and controller Home shortcut settings](docs/screenshots/settings-violet-glass.png) |

In the same panel, enable the **Controller Home button shortcut** on Windows or Linux. Press once to open TV Mode. Press twice to return to the desktop library and request closing the game when PeraGames can identify its window. Linux needs access to the controller. Closing the game with the shortcut requires `wmctrl` and an X11 or XWayland window.

## TV Mode

Choose **Amber Cinema**, **Amber Panel**, or **Amber Gallery** in **Appearance**. Press **A/Enter** to select, **B/Esc** to go back, or **Y** to view game information and add it to your favorites. Use **LB/RB** on a controller to switch pages.

![TV Mode appearance settings](docs/screenshots/tv-appearance.jpg)

### Amber Cinema

![Amber Cinema](docs/screenshots/tv-cinema.jpg)

![PC library in Cinema TV Mode](docs/screenshots/tv-pc-library.jpg)

### Amber Panel

![Amber Panel](docs/screenshots/tv-panel.jpg)

### Amber Gallery

![Amber Gallery](docs/screenshots/tv-gallery.jpg)

![PC library in Gallery TV Mode](docs/screenshots/tv-gallery-library.jpg)

## Development

Run `npm install`, `npm test`, and `npm start` in the project directory. Library data and favorites are stored in your local PeraGames profile.
