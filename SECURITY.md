# Sécurité

## Signaler une faille

Merci de **ne pas** ouvrir de ticket public pour une faille de sécurité.

Utilisez le signalement privé de GitHub : https://github.com/Justok16/controle-site-fr/security/advisories/new (onglet **Security**, puis **Report a vulnerability**).

Si ce formulaire n'est pas disponible, ouvrez un ticket qui demande seulement un moyen de contact privé, **sans aucun détail** sur la faille.

## Délais et divulgation

- Accusé de réception sous 7 jours.
- Correction visée sous 30 jours selon la gravité.
- Divulgation coordonnée : la faille est rendue publique (avis de sécurité GitHub) une fois la correction publiée sur npm, au plus tard 90 jours après le signalement.
- Vous serez cité si vous le souhaitez.

## Versions suivies

Seule la dernière version publiée sur npm reçoit des corrections.

## Ce que fait l'outil

- La commande `controle-site-fr` lit des fichiers sur votre ordinateur. Elle n'envoie rien sur Internet.
- La version en ligne contrôle les fichiers dans votre navigateur. Ils ne sont pas envoyés.
- Seul le contrôle « par adresse » passe par le serveur : il télécharge la page publique demandée (2 Mo au plus) et refuse les adresses internes ou privées.

---

*English:* please report vulnerabilities privately at https://github.com/Justok16/controle-site-fr/security/advisories/new, not in public issues. Acknowledgement within 7 days; coordinated disclosure once a fix is released, at most 90 days after the report.
