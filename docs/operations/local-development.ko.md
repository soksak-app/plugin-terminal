# 로컬 개발

[English](local-development.md)

terminal은 릴리즈하기 전에 로컬 빌드로 개발하고 일회용 앱 인스턴스에서 증명한다. 릴리즈한 것은 설치되면 정해진 자리에 들어간다. 로컬 개발은
플러그인, 플러그인이 요구하는 VT sidecar, core를 로컬 소스에서 빌드하고, 각 결과를 인스턴스의 그 자리에 바로 넣는다. 파일, 구조, 기록은
같은 버전을 설치했을 때 남는 것과 같다. 그래서 인스턴스는 설치했을 때 실행될 것을 실행한다. 로컬 registry index나 `file:` 릴리즈로 설치를
대신하지 않는다.

## 설치 자리

`<설정 폴더>`는 앱에 `--config-dir`로 주는 폴더다. 일회용 인스턴스마다 자기 폴더가 있다.

| 부품 | 빌드 결과 | 설치 자리 |
| --- | --- | --- |
| terminal | `pnpm pack` | `<설정 폴더>/plugins/terminal/<버전>/`: 팩의 `package/` 항목(`package.json`, `package.json`의 `files`, `README.md`, `README.ko.md`, `LICENSE`). 폴더 mode는 0700 |
| VT sidecar | sidecar 저장소의 `make release`(빌드한 폴더의 `npm pack`) | `<설정 폴더>/sidecars/soksak-sidecar-vt-alacritty/<버전>/<플랫폼>/`. 릴리즈의 mode를 지킨다 |
| core (mygo) | 앱 번들 | 인스턴스가 시작하는 번들. `sok-mygo`가 담은 core root에서 페이지와 view에 플러그인 API를 준다 |

`<설정 폴더>/plugins/installed.json`에는 설치기가 쓰는 기록이 있다(core [installation layout](https://github.com/soksak-app/core/blob/main/docs/spec/installation.md#installation-layout)):
`terminal: {version, path: "plugins/terminal/<버전>", enabled: true, sidecars: {"@soksak/sidecar-vt-alacritty": "<plugin.json의 범위>"}}`와,
그 범위 안의 넣은 버전으로 `sidecars: {"@soksak/sidecar-vt-alacritty": {version, path}}`다. 인스턴스에는 `plugins/registry.json`이 없어서,
시작할 때 index를 읽지 않고 플러그인을 업데이트하지 않는다.

## 실행 중인 인스턴스가 새 빌드를 받는 법

| 바뀐 것 | 인스턴스에 필요한 것 |
| --- | --- |
| terminal, sidecar 범위가 같음 | 창마다 `host.window.reload`. 페이지가 설치 폴더의 파일을 다시 읽는다 |
| sidecar 범위가 다른 terminal | 앱을 끝내고 다시 시작한다. 호스트는 시작할 때 sidecar를 선언하기 때문이다 |
| VT sidecar | service 프로세스(`sok-vt-alacritty --service-dir <설정 폴더>/services/sok-vt-alacritty`)를 SIGTERM으로 끝낸다. 호스트가 설치된 실행 파일로 다시 띄우고, 그 service의 session은 끝나며, 터미널 탭마다 새 session을 시작한다 |
| core | `host.quit`, 빌드, 같은 `--config-dir`로 시작, 그리고 프로젝트의 `core.project.open`. 이것이 탭을 되돌린다 |

## 인스턴스 검사

- `plugins/installed.json`은 같은 팩을 `sok plugin install`로 빈 설정 폴더에 설치한 것과 바이트가 같고, `plugins/`와 `sidecars/`는 경로,
  mode, 크기, sha256이 같다.
- 실행 중인 VT service는 설치된 실행 파일(같은 inode)을 매핑하고, 그 sha256은 빌드의 것이다. 탭의 셸은 부모 프로세스의 sha256을 출력하고,
  그것이 그 실행 파일이다.
- 창의 still capture는 `diagnostics.window.draw-covered`를 켠 채로 찍는다. 가려진 창은 터미널을 그리지 않기 때문이다.
