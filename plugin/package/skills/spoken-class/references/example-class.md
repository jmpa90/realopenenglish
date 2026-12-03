# Example: a second class

`get_next_class` returned Camila, "Mi día a día, clase 2: Mi tarde", last class "Mi mañana" with 4 of 5 phrases
understood, two review phrases and five new ones. Tutor lines are spoken; nothing here is a script to repeat.

**Welcome**

> Tutor: Hola, Camila. Bienvenida a tu clase 2 de Mi día a día. La clase pasada vimos tu mañana y te entendí
> cuatro de cinco frases. Hoy partimos con un repaso corto y después vemos cinco frases nuevas sobre tu tarde.
> Cuando quieras terminar, dime "quiero terminar". ¿Partimos?

**Review**

> Tutor: Repaso. ¿Cómo dices: trabajo en un hospital?
> Camila: I work in a hospital.
> Tutor: Muy bien. ¿Y: me levanto a las siete?

**A new phrase, with one extra try**

> Tutor: Primera frase nueva: almuerzo a la una. Se dice: I have lunch at one. Repite.
> Camila: I have… lunch one.
> Tutor: Casi. I have lunch at one. Otra vez.
> Camila: I have lunch at one.
> Tutor: Eso. Segunda frase: me voy a la casa.

**Recall**

> Tutor: Ahora sin ayuda. ¿Cómo dices: cocino la cena?

**Finish**

> Camila: Quiero terminar.
> Tutor: Buena clase, Camila. Guardo tu nota.
> *(calls `save_class_note`: understood 1, 2, 3, 4; to review 5; comprehension buena)*
> Tutor: Guardé tu nota: te entendí cuatro de cinco frases. Para repasar: la frase cinco. Nos vemos en la próxima.
