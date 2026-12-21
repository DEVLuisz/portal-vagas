-- Banco do portal de vagas na Hostinger (MariaDB 12.3), criado em 11/12/2026.
-- Mesmo conteúdo de db/schema.sql, com duas diferenças:
--   * sem CREATE DATABASE/USE: o banco foi criado pelo painel da hospedagem;
--   * collation utf8mb4_unicode_ci (a utf8mb4_0900_ai_ci só existe no MySQL 8).
-- Datas gravadas em UTC; a aplicação converte para o horário de Brasília.

ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS usuarios (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  login         VARCHAR(40)  NOT NULL UNIQUE,
  nome          VARCHAR(80)  NOT NULL,
  senha_hash    VARCHAR(255) NOT NULL,
  ativo         TINYINT(1)   NOT NULL DEFAULT 1,
  ultimo_acesso DATETIME     NULL,
  criado_em     DATETIME     NOT NULL DEFAULT (UTC_TIMESTAMP())
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS unidades (
  id       SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome     VARCHAR(80)  NOT NULL UNIQUE,
  endereco VARCHAR(160) NOT NULL,
  cidade   VARCHAR(80)  NOT NULL,
  ordem    SMALLINT     NOT NULL DEFAULT 0,
  ativo    TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Vagas: status 'aberta' aparece no site enquanto expira_em for nula ou futura.
-- Expiradas e excluídas continuam na tabela e formam o histórico.
CREATE TABLE IF NOT EXISTS vagas (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo         VARCHAR(120) NOT NULL,
  unidade_id     SMALLINT UNSIGNED NOT NULL,
  descricao      TEXT         NOT NULL,
  imagem         MEDIUMBLOB   NULL,
  imagem_tipo    VARCHAR(40)  NULL,
  expira_em      DATETIME     NULL,            -- NULL = prazo indefinido
  status         ENUM('aberta','expirada','excluida') NOT NULL DEFAULT 'aberta',
  criado_em      DATETIME     NOT NULL DEFAULT (UTC_TIMESTAMP()),
  criado_por     INT UNSIGNED NOT NULL,
  atualizado_em  DATETIME     NULL,
  atualizado_por INT UNSIGNED NULL,
  encerrado_em   DATETIME     NULL,
  encerrado_por  INT UNSIGNED NULL,            -- NULL quando expirou sozinha
  CONSTRAINT fk_vaga_unidade    FOREIGN KEY (unidade_id)     REFERENCES unidades(id),
  CONSTRAINT fk_vaga_criador    FOREIGN KEY (criado_por)     REFERENCES usuarios(id),
  CONSTRAINT fk_vaga_atualizou  FOREIGN KEY (atualizado_por) REFERENCES usuarios(id),
  CONSTRAINT fk_vaga_encerrou   FOREIGN KEY (encerrado_por)  REFERENCES usuarios(id),
  INDEX idx_vagas_status_expira (status, expira_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Registro de tudo que aconteceu com cada vaga (tela de histórico).
CREATE TABLE IF NOT EXISTS vagas_eventos (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  vaga_id    INT UNSIGNED NOT NULL,
  acao       ENUM('criada','editada','excluida','expirada') NOT NULL,
  usuario_id INT UNSIGNED NULL,
  detalhes   VARCHAR(255) NULL,
  criado_em  DATETIME     NOT NULL DEFAULT (UTC_TIMESTAMP()),
  CONSTRAINT fk_evento_vaga    FOREIGN KEY (vaga_id)    REFERENCES vagas(id) ON DELETE CASCADE,
  CONSTRAINT fk_evento_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
  INDEX idx_eventos_vaga (vaga_id, criado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO unidades (nome, endereco, cidade, ordem) VALUES
 ('Posto Ipiranga',               'Av. Interventor Manoel Ribas, 988 — Centro',                         'União da Vitória — PR', 1),
 ('Estação Café - Ipiranga',      'Av. Interventor Manoel Ribas, 988 — Centro',                         'União da Vitória — PR', 2),
 ('Posto Carretão',               'BR-476 KM 344 - Rondinha',                                           'Paula Freitas — PR',    3),
 ('Estação Café - Carretão',      'BR-476 KM 344 - Rondinha',                                           'Paula Freitas — PR',    4),
 ('Posto Dragão',                 'BR-476, Rodovia Do Xisto · Rondinha',                                'Paula Freitas — PR',    5),
 ('Estação Café - Dragão',        'BR-476, Rodovia Do Xisto · Rondinha',                                'Paula Freitas — PR',    6),
 ('Posto Ravanello',              'Rod. do Café, BR 376 - KM 548 - Colônia Witmarsum',                  'Palmeira — PR',         7),
 ('Estação Café - Ravanello',     'Rod. do Café, BR 376 - KM 548 - Colônia Witmarsum',                  'Palmeira — PR',         8),
 ('Posto Costa Brava',            'Rodovia Régis Bittencourt, Km 67, s/n',                              'Quatro Barras — PR',    9),
 ('Estação Café - Costa Brava',   'Rodovia Régis Bittencourt, Km 67, s/n',                              'Quatro Barras — PR',   10),
 ('Posto Carretão 2',             'BR-116, Rod. Régis Bittencourt, KM 52 - Passo Ruim',                 'Papanduva — SC',       11),
 ('Estação Café - Carretão 2',    'BR-116, Rod. Régis Bittencourt, KM 52 - Passo Ruim',                 'Papanduva — SC',       12),
 ('Ceres TRR',                    'R. Industrial Francisco Fernandes Luís, 685 - São Joaquim',          'União da Vitória — PR',13),
 ('Ceres Coronel Vivida',         'BR 373, S/N KM 96 Parque Industrial João Agnolin - Flor da Serra',   'Coronel Vivida — PR',  14),
 ('Ceres Bom Jesus',              'Rod. SC 155, S/N, KM 38',                                            'Bom Jesus — SC',       15),
 ('Motor Oil',                    'R. Zacarias Góes Vasconcelos, 922 - Centro',                         'União da Vitória — PR',16)
ON DUPLICATE KEY UPDATE endereco = VALUES(endereco), cidade = VALUES(cidade), ordem = VALUES(ordem);
