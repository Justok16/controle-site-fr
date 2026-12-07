# Sécurité

## Signaler une faille

Merci de **ne pas** ouvrir de ticket public pour une faille de sécurité.

Utilisez le signalement privé de GitHub : onglet **Security**, puis **Report a vulnerability**.

Je réponds sous 7 jours. Une fois la correction publiée, vous serez cité si vous le souhaitez.

## Versions suivies

Seule la dernière version publiée sur npm reçoit des corrections.

## Ce que fait l'outil

- La commande `controle-site-fr` lit des fichiers sur votre ordinateur. Elle n'envoie rien sur Internet.
- La version en ligne contrôle les fichiers dans votre navigateur. Ils ne sont pas envoyés.
- Seul le contrôle « par adresse » passe par le serveur : il télécharge la page publique demandée (2 Mo au plus) et refuse les adresses internes ou privées.

---

*English:* please report vulnerabilities privately through GitHub's **Security → Report a vulnerability**, not in public issues.
