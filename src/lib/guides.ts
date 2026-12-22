export type Guide = {
  slug: string;
  metier: string;
  titre: string;
  seo: [string, string];
  resume: string;
  intro: string;
  moment: string;
  modeles: [string, string][];
  hesitations: [string, string][];
  eviter: string[];
  // Exemple fictif : devis envoyés, réponses sans relance, réponses après relance, devis signés en tout.
  exemple: [number, number, number, number];
  faq: [string, string][];
};

export const JOURS = ["J+1", "J+3", "J+7"];

export const GUIDES: Guide[] = [
  {
    slug: "plombier-chauffagiste",
    metier: "Plombier, chauffagiste",
    titre: "Relancer un devis de plomberie ou de chauffage",
    seo: ["Relancer un devis de plomberie : 3 modèles d'e-mails", "Modèles d'e-mails à copier pour relancer un devis de plomberie ou de chauffage à J+1, J+3 et J+7, et réponses aux hésitations des clients."],
    resume: "Distinguer la panne du projet, et répondre aux questions sur la marque ou la capacité.",
    intro: "Un chauffe-eau en panne et une salle de bains à refaire ne se relancent pas de la même façon. Dans le premier cas, le client appelle le premier plombier disponible. Dans le second, il compare et il lui faut du temps.",
    moment: "Pour une fuite ou une panne, téléphonez le jour même : un e-mail trois jours plus tard arrive trop tard. Pour une chaudière, une pompe à chaleur ou une salle de bains, l'e-mail convient bien, car le client peut relire le devis tranquillement et vous répondre le soir.",
    modeles: [
      ["Votre devis pour [travaux]", "Bonjour [prénom],\n\nJe vous ai envoyé hier le devis pour [travaux]. L'avez-vous bien reçu ?\n\nSi la marque ou la capacité de l'appareil vous pose question, dites-le-moi : je vous expliquerai pourquoi je l'ai choisi.\n\nBonne journée,\n[votre nom]"],
      ["Une question sur votre devis de plomberie ?", "Bonjour [prénom],\n\nJe reviens vers vous pour [travaux]. Si le montant vous fait hésiter, je peux regarder avec vous un autre modèle, ou faire les travaux en deux étapes.\n\nVous pouvez répondre directement à ce message.\n\n[votre nom]"],
      ["Dernier message au sujet de votre devis", "Bonjour [prénom],\n\nSans nouvelle de votre part, je ne vous écrirai plus au sujet de ce devis. Il reste valable jusqu'au [date].\n\nSi votre installation actuelle montre un signe de faiblesse d'ici là, appelez-moi.\n\n[votre nom]"],
    ],
    hesitations: [
      ["« J'ai vu le même chauffe-eau moins cher en magasin. »", "Détaillez ce que votre prix ajoute à l'appareil : la dépose de l'ancien, les raccords, la mise en service et la garantie sur votre pose."],
      ["« Combien de temps serai-je sans eau chaude ? »", "Donnez une durée réaliste et l'heure à laquelle vous coupez l'eau. C'est souvent la vraie question derrière le silence."],
      ["« Est-ce que je peux attendre l'hiver prochain ? »", "Répondez franchement. Si l'appareil peut tenir, dites-le : le client se souviendra de vous le jour où il faudra le changer."],
    ],
    eviter: ["Annoncer une date d'intervention que vous n'êtes pas sûr de tenir.", "Relancer par e-mail un client qui a une fuite en cours.", "Citer une aide financière sans avoir vérifié que le client y a droit."],
    exemple: [12, 4, 3, 5],
    faq: [
      ["Faut-il relancer un devis de dépannage ?", "Oui, mais par téléphone et le jour même. Passé ce délai, le client a en général trouvé quelqu'un d'autre."],
      ["Que faire si le prix du matériel a changé depuis le devis ?", "Tant que la date de validité n'est pas passée, votre prix vous engage. Après cette date, envoyez un devis mis à jour au lieu de relancer l'ancien."],
      ["Puis-je proposer un appareil moins cher dans la relance ?", "Oui, si vous dites ce qui change : la capacité, la garantie ou la consommation. Joignez alors un second devis, pour que le client compare deux documents complets."],
    ],
  },
  {
    slug: "electricien",
    metier: "Électricien",
    titre: "Relancer un devis d'électricité",
    seo: ["Relancer un devis d'électricien : e-mails prêts à copier", "Comment relancer un devis d'électricité que le client n'a pas compris : trois e-mails à copier, les questions fréquentes et les erreurs à éviter."],
    resume: "Expliquer un devis technique et distinguer le nécessaire de ce qui peut attendre.",
    intro: "Tableau, différentiel, mise à la terre : un devis d'électricité est difficile à lire pour un particulier. Beaucoup de clients ne répondent pas parce qu'ils n'osent pas dire qu'ils n'ont pas compris.",
    moment: "Servez-vous de la première relance pour proposer une explication, pas pour demander une décision. La deuxième peut classer les travaux par priorité. Si vous avez constaté un danger pendant la visite, n'attendez pas une relance : écrivez-le au client tout de suite.",
    modeles: [
      ["Des explications sur votre devis d'électricité", "Bonjour [prénom],\n\nVoici un mot au sujet du devis que je vous ai envoyé pour [travaux]. Certaines lignes sont techniques, et c'est normal d'avoir des questions.\n\nVoulez-vous que je vous les explique par téléphone ? Dix minutes suffisent.\n\n[votre nom]"],
      ["Ce qui est nécessaire, ce qui peut attendre", "Bonjour [prénom],\n\nPour vous aider à décider, je peux séparer le devis en deux : d'un côté ce qui touche à la sécurité, de l'autre ce qui relève du confort.\n\nEst-ce que cela vous serait utile ?\n\n[votre nom]"],
      ["Votre projet d'électricité", "Bonjour [prénom],\n\nJe n'ai pas eu de retour pour [travaux], je classe donc votre dossier de mon côté. Mes notes de visite sont gardées : si vous reprenez le projet, nous repartirons de là.\n\nBien à vous,\n[votre nom]"],
    ],
    hesitations: [
      ["« Est-ce vraiment obligatoire ? »", "Dites pour chaque ligne si elle répond à un danger constaté, à une règle, ou à un choix de confort. Ne mélangez pas les trois."],
      ["« Faut-il casser les murs ? »", "Expliquez où passent les câbles, ce qui se fait en apparent et qui rebouche. Beaucoup de clients craignent surtout les travaux qui suivent les vôtres."],
      ["« Pourrai-je rester chez moi pendant les travaux ? »", "Indiquez les coupures prévues, pièce par pièce si vous le pouvez."],
    ],
    eviter: ["Faire peur pour obtenir une signature. Si l'installation présente un danger, dites lequel, précisément et par écrit.", "Utiliser des sigles sans les expliquer.", "Envoyer la même relance à un propriétaire et à son locataire."],
    exemple: [10, 3, 3, 4],
    faq: [
      ["Comment relancer un client qui ne comprend pas le devis ?", "Reprenez une seule ligne et expliquez-la avec des mots courants. Une question précise obtient plus facilement une réponse que « Avez-vous pris votre décision ? »."],
      ["Faut-il baisser le prix à la deuxième relance ?", "Pas d'emblée. Proposez plutôt de réduire les travaux ou de les étaler, sinon le client pensera que le premier prix était gonflé."],
      ["Que faire si le client a un devis moins cher ?", "Proposez-lui de comparer les deux devis ligne par ligne : le nombre de circuits, le matériel et la remise en état. Les écarts viennent souvent de ce qui n'est pas compté."],
    ],
  },
  {
    slug: "peintre",
    metier: "Peintre",
    titre: "Relancer un devis de peinture",
    seo: ["Relancer un devis de peinture : modèles J+1, J+3, J+7", "Teintes, nombre de pièces, dates : comment relancer un devis de peinture avec une question simple. Trois e-mails à copier pour artisan peintre."],
    resume: "Poser une question facile, sur les teintes ou le nombre de pièces.",
    intro: "Le client d'un peintre a rarement une urgence. Il hésite sur les couleurs, se demande s'il ferait le travail lui-même, puis passe à autre chose. Une question facile suffit souvent à relancer la conversation.",
    moment: "Le soir ou en fin de semaine, quand le client est chez lui devant ses murs. Si vous avez laissé un nuancier, parlez-en dès le premier message : c'est une bonne raison d'écrire.",
    modeles: [
      ["Avez-vous choisi vos teintes ?", "Bonjour [prénom],\n\nMerci pour votre accueil lors de ma visite. Avez-vous pu regarder le devis pour [travaux] ?\n\nSi vous hésitez entre deux couleurs, envoyez-moi une photo de la pièce en plein jour : je vous dirai ce que j'en pense.\n\n[votre nom]"],
      ["Commencer par une seule pièce ?", "Bonjour [prénom],\n\nSi l'ensemble vous paraît beaucoup d'un coup, nous pouvons commencer par une pièce et voir la suite ensuite.\n\nLaquelle vous gêne le plus aujourd'hui ?\n\n[votre nom]"],
      ["Votre projet de peinture", "Bonjour [prénom],\n\nJe prépare mon planning et je n'y ai pas inscrit votre chantier, faute de réponse. Aucun souci si le projet attend.\n\nLe devis reste valable jusqu'au [date], et vous pouvez garder le nuancier.\n\n[votre nom]"],
    ],
    hesitations: [
      ["« Je pourrais le faire moi-même. »", "Parlez de la préparation : lessivage, rebouchage, ponçage. C'est elle qui prend du temps et qui fait la différence une fois la peinture sèche."],
      ["« Je n'arrive pas à me décider sur la couleur. »", "Proposez un essai sur un mètre carré, ou deux teintes au lieu d'un nuancier entier."],
      ["« Faut-il vider les pièces ? »", "Dites ce que vous déplacez, ce que vous protégez et ce que le client doit faire avant votre arrivée."],
    ],
    eviter: ["Promettre une remise si le client signe vite, sans l'avoir écrite dans le devis avec sa durée.", "Demander « Alors, c'est oui ou c'est non ? ».", "Critiquer les couleurs choisies par le client."],
    exemple: [15, 5, 4, 6],
    faq: [
      ["Combien de fois relancer un devis de peinture ?", "Trois messages suffisent : un le lendemain, un deux jours plus tard et un dernier à une semaine. Au-delà, vous risquez surtout d'agacer."],
      ["Peut-on découper un devis de peinture après l'avoir envoyé ?", "Oui, en envoyant un nouveau devis pour la pièce choisie. Précisez si le prix par pièce change, car la mise en place est la même pour une pièce ou pour trois."],
      ["Que répondre à un client qui veut attendre le printemps ?", "Demandez-lui le mois qu'il préfère et s'il accepte que vous lui réécriviez à ce moment-là. Notez sa réponse."],
    ],
  },
  {
    slug: "menuisier",
    metier: "Menuisier",
    titre: "Relancer un devis de menuiserie",
    seo: ["Relancer un devis de menuiserie : fenêtres, portes, escaliers", "Délai de fabrication, choix du matériau : trois e-mails à copier pour relancer un devis de menuiserie sans exagérer l'urgence."],
    resume: "Rappeler le délai de fabrication, sans l'exagérer.",
    intro: "Une fenêtre ou un escalier se fabrique sur mesure. Le client découvre souvent trop tard que le délai commence à la commande, pas au devis. Le lui rappeler est utile, à condition de donner le vrai délai.",
    moment: "Vérifiez le délai de votre fournisseur ou de votre atelier avant d'écrire. Si le client a une date en tête, un emménagement ou une naissance par exemple, calculez avec lui la date limite de commande au lieu d'insister.",
    modeles: [
      ["Votre devis pour [travaux]", "Bonjour [prénom],\n\nJ'espère que le devis pour [travaux] est clair. Le matériau, l'ouverture et la couleur peuvent encore changer : dites-moi si vous voulez voir une autre version.\n\n[votre nom]"],
      ["Le délai de fabrication pour votre projet", "Bonjour [prénom],\n\nUne précision qui peut vous aider : la fabrication prend actuellement [délai réel] à partir de la commande, puis il faut compter la pose.\n\nAvez-vous une date à respecter ? Je vous dirai si c'est possible.\n\n[votre nom]"],
      ["Je garde vos mesures", "Bonjour [prénom],\n\nJe n'ai pas eu de réponse au sujet de [travaux], je ne vous relancerai donc plus. Je garde les mesures prises chez vous : elles serviront si vous reprenez le projet.\n\n[votre nom]"],
    ],
    hesitations: [
      ["« Bois, PVC ou aluminium, je ne sais pas. »", "Comparez-les sur ce que le client verra chaque jour : l'entretien, l'épaisseur du cadre et l'aspect."],
      ["« Pourquoi est-ce plus cher qu'en grande surface ? »", "Expliquez la prise de mesures, la fabrication à la cote et le réglage après la pose."],
      ["« Et si les mesures sont fausses ? »", "Rappelez que vous les vérifiez avant de lancer la fabrication, et que l'erreur serait alors à votre charge si c'est bien votre règle."],
    ],
    eviter: ["Inventer une hausse de prix ou une fin de stock.", "Lancer une commande sur un accord oral.", "Annoncer un délai de pose sans avoir celui du fournisseur."],
    exemple: [8, 2, 3, 3],
    faq: [
      ["Peut-on parler du délai de fabrication dans une relance ?", "Oui, c'est une information utile si elle est exacte. Écrivez le délai du moment, et corrigez-le si votre fournisseur le change."],
      ["Le client demande une modification, faut-il refaire le devis ?", "Oui. Une nouvelle essence de bois ou une autre ouverture change le prix et la fabrication. Annulez l'ancien devis pour qu'il ne circule pas deux versions."],
      ["Que faire quand le client attend l'accord de sa copropriété ?", "Demandez la date de la réponse et arrêtez les relances jusque-là. Proposez une fiche technique s'il en a besoin pour son dossier."],
    ],
  },
  {
    slug: "couvreur",
    metier: "Couvreur",
    titre: "Relancer un devis de toiture",
    seo: ["Relancer un devis de toiture : e-mails pour couvreur", "Rassurer un client qui se méfie du démarchage : trois e-mails à copier pour relancer un devis de couverture, avec photos et date de visite."],
    resume: "Rassurer un client qui compare et qui se méfie du démarchage.",
    intro: "Une toiture coûte cher, se voit mal depuis le sol et fait l'objet de démarchage abusif. Le client compare plusieurs devis et reste sur ses gardes. Votre relance doit montrer que vous répondez à sa demande.",
    moment: "Rappelez la date de votre visite dès la première phrase. Une tuile cassée ou une infiltration mérite un appel. Pour une réfection complète, laissez au client le temps de réunir ses autres devis.",
    modeles: [
      ["Suite à ma visite du [date]", "Bonjour [prénom],\n\nVous m'avez demandé un devis pour [travaux], et je suis passé chez vous le [date]. L'avez-vous bien reçu ?\n\nJe peux vous renvoyer les photos prises sur le toit, avec une explication pour chacune.\n\n[votre nom]"],
      ["Pour comparer vos devis de toiture", "Bonjour [prénom],\n\nVous comparez peut-être plusieurs devis, et vous avez raison. Regardez surtout si l'échafaudage, l'évacuation des gravats et le traitement de la charpente sont compris.\n\nJe peux aussi vous envoyer mon attestation d'assurance décennale.\n\n[votre nom]"],
      ["Votre toiture, dernier message", "Bonjour [prénom],\n\nJe ne vous solliciterai plus pour ce devis. Je vous conseille simplement de jeter un œil à la toiture après un coup de vent.\n\nSi vous avez une question plus tard, mon numéro est le [téléphone].\n\n[votre nom]"],
    ],
    hesitations: [
      ["« Comment savoir si c'est vraiment nécessaire ? »", "Montrez les photos et dites ce qui se passera si rien n'est fait, sans dramatiser. Proposez une réparation si elle suffit."],
      ["« Les prix vont du simple au double. »", "Aidez le client à comparer la même chose : surface, matériau, échafaudage, écran sous toiture, évacuation des déchets."],
      ["« Et s'il pleut pendant les travaux ? »", "Expliquez comment vous bâchez et qui surveille le chantier le week-end."],
    ],
    eviter: ["Relancer un client qui n'a rien demandé, ou l'appeler à répétition.", "Annoncer un effondrement ou une infiltration que vous n'avez pas constatés.", "Demander un acompte important pour « bloquer le prix »."],
    exemple: [9, 2, 2, 3],
    faq: [
      ["Comment ne pas être pris pour un démarcheur ?", "Citez la date de la visite, la demande du client et le numéro du devis. Signez avec le nom de votre entreprise et un téléphone auquel vous répondez."],
      ["Faut-il envoyer les photos du toit avec la relance ?", "Proposez-les, puis envoyez-les si le client les veut. Trois photos commentées valent mieux que vingt sans explication."],
      ["Le client doit d'abord voir son assurance, que faire ?", "Demandez-lui de quel document il a besoin et arrêtez les relances jusqu'à la réponse de l'assureur. Mettez une date dans votre agenda pour prendre des nouvelles."],
    ],
  },
];
