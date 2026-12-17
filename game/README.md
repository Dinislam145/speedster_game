# Speedster

Вертикальная 3D-гонка на Phaser AE. Карта выбирается до заезда. Геометрия, трафик и безопасная траектория используют единый профиль дороги. В текущей сборке доступен ночной город.

Из корня проекта запустите `npm run -s serve` и откройте адрес из вывода CLI.

- [Как проверить игру и отладочные команды](NOTES.md)
- [Архитектура и зависимости](../docs/architecture/README.md)
- [Профиль дороги и настройка полос](../docs/architecture/road.md)
- [Как подключить новую локацию](../docs/architecture/adding-location.md)
- [Руководство по 3D-ядру](docs/make-a-3d-game.md)
- [ТЗ первого прототипа, исторический документ](../docs/prototype-spec.md)

Полная проверка из корня проекта

```sh
npm run -s typecheck
npm run -s test:traffic
npm run -s build
npm run -s smoke -- --seconds 125
```
