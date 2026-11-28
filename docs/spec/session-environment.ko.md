# 세션 환경

[English](session-environment.md)

터미널 탭은 시작 매개변수에 값을 넣지 않은 변수로 프로그램을 시작할 수 있다. 호출자가 변수를 일회용 핸들 아래에 스테이지하고, 탭은 시작 매개변수에 그 핸들을 적는다. 값은 open 요청에서 프로그램 프로세스의 환경으로만 vt 사이드카에 도달한다([vt-core open](https://github.com/soksak-app/vt/blob/main/docs/spec/vt-core.ko.md)).

## 핸들

- 탭의 시작 매개변수는 `program`, `args`, `role`과 함께 `handle`을 받는다. `handle`은 소문자 16진수 32자의 문자열이다. `program`이 없는 `handle`은 `handle requires program`으로, 형식이 틀린 핸들은 `launch handle must be 32 lowercase hexadecimal characters`로 거부한다.
- 핸들은 `crypto.getRandomValues`가 만든 128비트 난수다. 스테이지한 페이지 밖에서는 아무것도 가리키지 않는다.
- 페이지는 핸들을 한 번만 리딤한다. 리딤은 변수를 돌려주기 전에 저장소에서 지운다. 알 수 없거나, 쓰였거나, 만료된 핸들은 `session handle is not staged`로 open을 거부하고 세션을 열지 않는다.
- 페이지는 리딤한 변수를 탭의 생존 기간 동안 메모리에 둔다. 그래서 사이드카 재연결 때도 같은 변수로 프로그램을 연다. 변수는 레이아웃, 상태 값, 로그 기록에 쓰이지 않으며, 표면이 닫히거나 페이지가 언로드되면 메모리에서 사라진다.

## 만료

- 리딤되지 않은 핸들은 스테이지 뒤 60초에 만료된다. 스테이지되고 리딤되지 않은 핸들을 알리는 이벤트 원천이 없으므로 만료는 타이머다. 타이머가 발동하면 페이지는 핸들을 지우고, 핸들과 값이 없는 로그 기록 `session.handle.expired`를 남긴다.
- 표면이 닫힘(`closing` 신호)과 페이지 언로드(`pagehide`)는 모든 스테이지된 핸들을 지우고 만료 타이머를 취소한다.

## open 요청

- 리딤한 핸들이 있으면 vt 사이드카로 보내는 open 요청은 `program`, `args`와 함께 `{name, value}` 객체의 배열인 `env`를 담는다.
- 로그 기록 `session.open`은 프로그램, 인자, 디렉터리와 `environment`의 변수 개수를 담는다. 값은 담지 않는다.
- 이름은 `=`나 NUL이 없는 빈 아닌 텍스트이고, 값은 NUL이 없는 텍스트다. 거부는 번호와 멤버를 밝히며 값은 밝히지 않는다.

## 스테이지

- 터미널 플러그인의 선언된 명령이 변수를 스테이지한다. `{variables: [{name, value}]}`를 받아 `{handle}`을 돌려준다. 명령은 `variables`를 비밀 값으로 선언하므로 명령 런타임은 값을 기록하지 않는다([명령 매개변수](https://github.com/soksak-app/core/blob/main/docs/spec/exposure.ko.md#command-parameters)). 스테이지 명령은 아직 선언되지 않았다.

## 변경 파일

- `ui/session-handles.js`: 스테이지된 핸들의 저장소, 만료, 페이지 종료 시 지우기.
- `ui/agent-role.js`: 시작 매개변수의 `handle` 멤버.
- `ui/terminal.js`: 세션 시작의 리딤, open 대상의 `env`, 값이 없는 로그 기록.
